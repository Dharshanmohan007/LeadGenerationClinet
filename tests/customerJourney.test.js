import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { createServer } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLIENT_ROOT = path.resolve(__dirname, '..');
const SRC_DIR = path.join(CLIENT_ROOT, 'src');

let viteServer;
let AuthContext;
let CustomerAuthContext;
let AppRoutes;
let HomePage;
let ApplyPageModule;
let Step1OtpVerification;
let Step4CibilConsentPan;
let Step5ReviewSubmit;
let DocumentReviewPanel;
let validationMod;
let rolesMod;
let metaPixelMod;
let seoMetadataMod;
let apiClientMod;
let customerServiceMod;

before(async () => {
  const viteConfig = (
    await import(pathToFileURL(path.join(CLIENT_ROOT, 'vite.config.js')).href)
  ).default;

  viteServer = await createServer({
    root: CLIENT_ROOT,
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
    logLevel: 'silent',
    configFile: false,
    plugins: viteConfig.plugins,
  });

  ({ AuthContext } = await viteServer.ssrLoadModule('/src/context/AuthContext.jsx'));
  ({ CustomerAuthContext } = await viteServer.ssrLoadModule(
    '/src/context/CustomerAuthContext.jsx'
  ));
  const routesMod = await viteServer.ssrLoadModule('/src/routes/AppRoutes.jsx');
  AppRoutes = routesMod.default;
  await routesMod.preloadAppRoutes();

  ({ default: HomePage } = await viteServer.ssrLoadModule(
    '/src/pages/customer/HomePage.jsx'
  ));
  ApplyPageModule = await viteServer.ssrLoadModule('/src/pages/customer/ApplyPage.jsx');
  ({ default: Step1OtpVerification } = await viteServer.ssrLoadModule(
    '/src/components/enquiry/Step1OtpVerification.jsx'
  ));
  ({ default: Step4CibilConsentPan } = await viteServer.ssrLoadModule(
    '/src/components/enquiry/Step4CibilConsentPan.jsx'
  ));
  ({ default: Step5ReviewSubmit } = await viteServer.ssrLoadModule(
    '/src/components/enquiry/Step5ReviewSubmit.jsx'
  ));
  ({ default: DocumentReviewPanel } = await viteServer.ssrLoadModule(
    '/src/components/dsa/enquiries/DocumentReviewPanel.jsx'
  ));
  validationMod = await viteServer.ssrLoadModule('/src/utils/enquiryValidation.js');
  rolesMod = await viteServer.ssrLoadModule('/src/constants/roles.js');
  metaPixelMod = await viteServer.ssrLoadModule('/src/services/metaPixel.js');
  seoMetadataMod = await viteServer.ssrLoadModule('/src/config/seoMetadata.js');
  apiClientMod = await viteServer.ssrLoadModule('/src/services/apiClient.js');
  customerServiceMod = await viteServer.ssrLoadModule('/src/services/customerService.js');
});

after(async () => {
  if (viteServer) {
    await viteServer.close();
  }
});

describe('MUKTIVA Phase 12 — New Customer UI, OTP Flow, CIBIL Consent & Document Centre', () => {
  it('1. removes Admin CRM Demo, fake phone, and fake CIBIL report while rendering Image 1 Hero content', () => {
    const homeHtml = renderToStaticMarkup(
      React.createElement(MemoryRouter, null, React.createElement(HomePage))
    );

    assert.ok(homeHtml.includes('Trusted Financial Partner'));
    assert.ok(homeHtml.includes('Get Personal Loan'));
    assert.ok(homeHtml.includes('₹5–10 LAKH'));
    assert.ok(homeHtml.includes('in Just Minutes'));
    assert.ok(homeHtml.includes('10.09%*'));
    assert.ok(homeHtml.includes('Track your application'));
    assert.ok(homeHtml.includes('Our Loan Solutions'));
    assert.ok(homeHtml.includes('A Simple, Guided Journey'));
    assert.ok(homeHtml.includes('CIBIL score guidance'));
    assert.ok(homeHtml.includes('after a bank rejection'));

    assert.equal(homeHtml.includes('Admin CRM Demo'), false);
    assert.equal(homeHtml.includes('Customer Portal Demo'), false);
    assert.equal(homeHtml.includes('98765 43210'), false);
    assert.equal(homeHtml.includes('Demo report retrieved'), false);
  });

  it('2. renders OTP states cleanly and protects mandatory 5-step progression', () => {
    const unverifiedOtpHtml = renderToStaticMarkup(
      React.createElement(
        CustomerAuthContext.Provider,
        {
          value: {
            customer: null,
            isAuthenticated: false,
            isCheckingAuth: false,
            sendOtp: async () => null,
            verifyOtp: async () => null,
            logoutCustomer: async () => {},
          },
        },
        React.createElement(Step1OtpVerification, { initialMobile: '' })
      )
    );
    assert.match(unverifiedOtpHtml, /Send Verification OTP/);
    assert.match(unverifiedOtpHtml, /id="otp-mobile"/);

    const verifiedOtpHtml = renderToStaticMarkup(
      React.createElement(
        CustomerAuthContext.Provider,
        {
          value: {
            customer: { mobile: '9876543210', mobileVerified: true },
            isAuthenticated: true,
            isCheckingAuth: false,
            sendOtp: async () => null,
            verifyOtp: async () => null,
            logoutCustomer: async () => {},
          },
        },
        React.createElement(Step1OtpVerification, {
          initialMobile: '9876543210',
          onSkipNext: () => {},
        })
      )
    );
    assert.match(verifiedOtpHtml, /OTP Session Active/);
    assert.match(verifiedOtpHtml, /\+91 9876543210/);
    assert.match(verifiedOtpHtml, /Continue to Personal Details/);

    // Mandatory field validation blocks incomplete step progression
    const step2Check = validationMod.validateCustomerStep(2, {
      ...validationMod.INITIAL_CUSTOMER_APPLICATION,
      name: '',
      email: 'bad-email',
      pincode: '123',
    });
    assert.equal(step2Check.isValid, false);
    assert.ok(step2Check.errors.name);
    assert.ok(step2Check.errors.email);
    assert.ok(step2Check.errors.pincode);
  });

  it('3. strictly disables PAN input until separate unchecked CIBIL consent checkbox is ticked and masks PAN display', () => {
    const baseData = {
      ...validationMod.INITIAL_CUSTOMER_APPLICATION,
      cibilConsent: false,
      pan: '',
    };

    const lockedHtml = renderToStaticMarkup(
      React.createElement(Step4CibilConsentPan, {
        formData: baseData,
        errors: {},
        onFieldChange: () => {},
        onFieldBlur: () => {},
      })
    );
    assert.ok(lockedHtml.includes('id="customer-cibilConsent"'));
    assert.ok(!lockedHtml.includes('id="customer-cibilConsent" checked'));
    assert.match(lockedHtml, /<input[^>]*id="customer-pan"[^>]*disabled=""/);
    assert.ok(lockedHtml.includes('CIBIL_INTEGRATION_NOT_CONFIGURED'));

    const unlockedHtml = renderToStaticMarkup(
      React.createElement(Step4CibilConsentPan, {
        formData: {
          ...baseData,
          cibilConsent: true,
          pan: 'ABCDE1234F',
        },
        errors: {},
        onFieldChange: () => {},
        onFieldBlur: () => {},
      })
    );
    assert.doesNotMatch(unlockedHtml, /<input[^>]*id="customer-pan"[^>]*disabled=""/);
    assert.ok(unlockedHtml.includes('ABXXXXXX4F'));
    assert.equal(validationMod.maskPanDisplay('abcde1234f'), 'ABXXXXXX4F');

    // Step 5 requires separate general enquiry consent and renders masked PAN without exposing raw PAN
    const reviewHtml = renderToStaticMarkup(
      React.createElement(
        MemoryRouter,
        null,
        React.createElement(Step5ReviewSubmit, {
          formData: {
            ...validationMod.INITIAL_CUSTOMER_APPLICATION,
            name: 'Priya Menon',
            email: 'priya@example.com',
            city: 'Chennai',
            pincode: '600001',
            employment: 'Salaried',
            company: 'Tech Corp',
            workLocation: 'Chennai',
            income: '75000',
            emi: '5000',
            amount: '400000',
            cibilConsent: true,
            pan: 'ABCDE1234F',
            consent: false,
          },
          verifiedMobile: '9876543210',
          errors: {},
          onFieldChange: () => {},
          onFieldBlur: () => {},
          onEditStep: () => {},
        })
      )
    );
    assert.ok(reviewHtml.includes('ABXXXXXX4F'));
    assert.equal(reviewHtml.includes('ABCDE1234F'), false);
    assert.ok(reviewHtml.includes('id="customer-consent"'));
  });

  it('4. submits 5-step verified enquiry only after backend returns referenceId and navigates to success', async () => {
    const validApp = {
      ...validationMod.INITIAL_CUSTOMER_APPLICATION,
      name: 'Arvind Kumar',
      email: 'arvind@example.com',
      city: 'Pune',
      pincode: '411001',
      productType: 'Personal Loan',
      purpose: 'Home renovation',
      employment: 'Salaried',
      company: 'Pune Cloud Ltd',
      workLocation: 'Pune',
      experience: '2–5 years',
      income: '80000',
      emi: '4000',
      amount: '500000',
      cibilConsent: true,
      pan: 'ABCDE1234F',
      consent: true,
    };

    const navCalls = [];
    const gaCalls = [];
    const metaCalls = [];

    const outcome = await ApplyPageModule.submitVerifiedCustomerEnquiry({
      formData: validApp,
      idempotencyKey: 'mkt_test_idem_1',
      submitFn: async (payload) => {
        assert.equal(payload.pan, 'ABCDE1234F');
        assert.equal(payload.cibilConsent, true);
        assert.equal(payload.consent, true);
        return {
          referenceId: 'LF-2026-000901',
          cibilStatus: 'CIBIL_INTEGRATION_NOT_CONFIGURED',
          panMasked: 'ABXXXXXX4F',
        };
      },
      trackGaSubmitFn: (p) => gaCalls.push(p),
      trackMetaLeadFn: (p) => metaCalls.push(p),
      navigateFn: (to, opts) => navCalls.push({ to, opts }),
    });

    assert.equal(outcome.submitted, true);
    assert.equal(outcome.referenceId, 'LF-2026-000901');
    assert.equal(gaCalls.length, 1);
    assert.equal(metaCalls.length, 1);
    assert.equal(navCalls[0].to, '/application-success');
    assert.equal(navCalls[0].opts.state.referenceId, 'LF-2026-000901');

    // Rejected backend call must not navigate or mark success
    await assert.rejects(
      ApplyPageModule.submitVerifiedCustomerEnquiry({
        formData: validApp,
        submitFn: async () => ({ referenceId: '' }),
        navigateFn: () => {
          throw new Error('Should not navigate without referenceId');
        },
      }),
      /no official enquiry reference ID/i
    );
  });

  it('5. protects customer portal routes, isolates Meta Pixel/SEO indexing, and renders admin DocumentReviewPanel', async () => {
    assert.equal(rolesMod.isCustomerPortalPathname('/customer/portal'), true);
    assert.equal(rolesMod.isCustomerPortalPathname('/customer/applications/LF-1'), true);
    assert.equal(rolesMod.isCustomerPortalPathname('/'), false);

    assert.equal(
      metaPixelMod.isPublicMetaRouteEligible({
        path: '/customer/portal',
        pageCategory: 'customer_portal',
      }),
      false
    );
    assert.equal(
      seoMetadataMod.getRouteMetadata('/customer/portal').robots,
      'noindex, nofollow'
    );
    assert.equal(
      seoMetadataMod.getRouteMetadata('/customer/applications/LF-1').robots,
      'noindex, nofollow'
    );

    // Unauthenticated access to /customer/portal must redirect cleanly away from private application data
    const unauthPortalHtml = renderToStaticMarkup(
      React.createElement(
        MemoryRouter,
        { initialEntries: ['/customer/portal'] },
        React.createElement(
          AuthContext.Provider,
          {
            value: {
              user: null,
              role: null,
              isAuthenticated: false,
              isCheckingAuth: false,
              sessionExpired: false,
              isDsa: false,
              isSuperAdmin: false,
            },
          },
          React.createElement(
            CustomerAuthContext.Provider,
            {
              value: {
                customer: null,
                isAuthenticated: false,
                isCheckingAuth: false,
              },
            },
            React.createElement(AppRoutes)
          )
        )
      )
    );
    assert.equal(unauthPortalHtml.includes('My Loan Applications'), false);

    // Admin DocumentReviewPanel renders upload-request UI cleanly
    const adminDocPanelHtml = renderToStaticMarkup(
      React.createElement(DocumentReviewPanel, {
        enquiryId: '507f1f77bcf86cd799439011',
        enquirySource: 'website',
      })
    );
    assert.match(adminDocPanelHtml, /Post-Review Document Requests/);
    assert.match(adminDocPanelHtml, /Request Document/);

    // Verify explicit OTP_PROVIDER_NOT_CONFIGURED 503 surfaces cleanly instead of opaque 500 text
    const origPost = apiClientMod.default.post;
    apiClientMod.default.post = async () => {
      const err = new Error('Request failed with status code 503');
      err.response = {
        status: 503,
        data: { errorCode: 'OTP_PROVIDER_NOT_CONFIGURED' },
      };
      throw err;
    };
    try {
      await assert.rejects(
        customerServiceMod.sendCustomerOtp({
          mobile: '9876543210',
          purpose: 'enquiry_verification',
        }),
        /SMS OTP service is not configured on the backend server yet/i
      );
    } finally {
      apiClientMod.default.post = origPost;
    }

    // Verify no browser storage identifiers leaked in src/
    const robotsTxt = fs.readFileSync(path.join(CLIENT_ROOT, 'public', 'robots.txt'), 'utf8');
    assert.match(robotsTxt, /^Disallow: \/customer/m);
    assert.equal(
      fs
        .readFileSync(path.join(SRC_DIR, 'services', 'customerService.js'), 'utf8')
        .includes('localStorage'),
      false
    );
  });
});
