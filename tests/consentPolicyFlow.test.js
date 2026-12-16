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
let StateCtxMod;
let CustomerAuthContext;
let Step1Mod;
let Step2Mod;
let Step3Mod;
let Step5Mod;
let PrivacyPolicyPage;
let TermsPage;
let validationMod;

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

  StateCtxMod = await viteServer.ssrLoadModule(
    '/src/context/CustomerApplicationStateContext.jsx'
  );
  ({ CustomerAuthContext } = await viteServer.ssrLoadModule(
    '/src/context/CustomerAuthContext.jsx'
  ));
  Step1Mod = await viteServer.ssrLoadModule(
    '/src/components/enquiry/Step1OtpVerification.jsx'
  );
  Step2Mod = await viteServer.ssrLoadModule(
    '/src/components/enquiry/Step2PersonalDetails.jsx'
  );
  Step3Mod = await viteServer.ssrLoadModule(
    '/src/components/enquiry/Step3FinancialDetails.jsx'
  );
  Step5Mod = await viteServer.ssrLoadModule(
    '/src/components/enquiry/Step5ReviewSubmit.jsx'
  );
  ({ default: PrivacyPolicyPage } = await viteServer.ssrLoadModule(
    '/src/pages/customer/PrivacyPolicyPage.jsx'
  ));
  ({ default: TermsPage } = await viteServer.ssrLoadModule(
    '/src/pages/customer/TermsPage.jsx'
  ));
  validationMod = await viteServer.ssrLoadModule('/src/utils/enquiryValidation.js');
});

after(async () => {
  if (viteServer) {
    await viteServer.close();
  }
});

describe('MUKTIVA Step 5 — Policy-Read Consent Gate & State Retention', () => {
  it('1. requires reviewing at least one legal policy (Privacy Policy or Terms) before unlocking consent', () => {
    assert.equal(
      StateCtxMod.hasReviewedAnyLegalPolicy({
        privacyPolicy: false,
        termsAndConditions: false,
      }),
      false
    );
    assert.equal(
      StateCtxMod.hasReviewedAnyLegalPolicy({
        privacyPolicy: true,
        termsAndConditions: false,
      }),
      true
    );
    assert.equal(
      StateCtxMod.hasReviewedAnyLegalPolicy({
        privacyPolicy: false,
        termsAndConditions: true,
      }),
      true
    );
  });

  it('2. renders Step 5 checkbox locked before policy click and unlocked after either policy is reviewed', () => {
    const formData = {
      ...validationMod.INITIAL_CUSTOMER_APPLICATION,
      name: 'Priya Menon',
      email: 'priya@example.com',
      city: 'Chennai',
      pincode: '600001',
      income: '75000',
      emi: '5000',
      amount: '400000',
      cibilConsent: true,
      pan: 'ABCDE1234F',
      consent: false,
    };

    const lockedHtml = renderToStaticMarkup(
      React.createElement(
        MemoryRouter,
        null,
        React.createElement(Step5Mod.default, {
          formData,
          verifiedMobile: '9876543210',
          errors: {},
          reviewedPolicies: { privacyPolicy: false, termsAndConditions: false },
          onFieldChange: () => {},
          onFieldBlur: () => {},
          onEditStep: () => {},
        })
      )
    );
    assert.ok(
      lockedHtml.includes(
        'Clicking this consent box opens our Privacy Policy and Terms first before enabling consent.'
      )
    );

    for (const reviewedPolicies of [
      { privacyPolicy: true, termsAndConditions: false },
      { privacyPolicy: false, termsAndConditions: true },
    ]) {
      const unlockedHtml = renderToStaticMarkup(
        React.createElement(
          MemoryRouter,
          null,
          React.createElement(Step5Mod.default, {
            formData,
            verifiedMobile: '9876543210',
            errors: {},
            reviewedPolicies,
            onFieldChange: () => {},
            onFieldBlur: () => {},
            onEditStep: () => {},
          })
        )
      );
      assert.ok(unlockedHtml.includes('Policy document reviewed. Click the box above to confirm your consent.'));
      assert.ok(unlockedHtml.includes('Viewed'));
    }
  });

  it('3. shows Back to Application Form navigation when visiting Privacy Policy or Terms from /apply and preserves Back to Home otherwise', () => {
    const privacyFromForm = renderToStaticMarkup(
      React.createElement(
        MemoryRouter,
        {
          initialEntries: [
            { pathname: '/privacy-policy', state: { fromApplyForm: true } },
          ],
        },
        React.createElement(PrivacyPolicyPage)
      )
    );
    assert.ok(privacyFromForm.includes('Back to Application Form'));
    assert.ok(privacyFromForm.includes('Back to Final Form'));

    const privacyDirect = renderToStaticMarkup(
      React.createElement(
        MemoryRouter,
        { initialEntries: ['/privacy-policy'] },
        React.createElement(PrivacyPolicyPage)
      )
    );
    assert.ok(privacyDirect.includes('Back to Home'));
    assert.equal(privacyDirect.includes('Back to Final Form'), false);

    const termsFromForm = renderToStaticMarkup(
      React.createElement(
        MemoryRouter,
        {
          initialEntries: [
            { pathname: '/terms-and-conditions', state: { fromApplyForm: true } },
          ],
        },
        React.createElement(TermsPage)
      )
    );
    assert.ok(termsFromForm.includes('Back to Application Form'));
    assert.ok(termsFromForm.includes('Back to Final Form'));

    const termsDirect = renderToStaticMarkup(
      React.createElement(
        MemoryRouter,
        { initialEntries: ['/terms-and-conditions'] },
        React.createElement(TermsPage)
      )
    );
    assert.ok(termsDirect.includes('Back to Home'));
    assert.equal(termsDirect.includes('Back to Final Form'), false);
  });

  it('4. preserves zero localStorage/sessionStorage usage across new application state modules', () => {
    for (const rel of [
      'context/CustomerApplicationStateContext.jsx',
      'components/common/PolicyReturnAction.jsx',
      'components/enquiry/Step5ReviewSubmit.jsx',
      'pages/customer/ApplyPage.jsx',
    ]) {
      const code = fs.readFileSync(path.join(SRC_DIR, rel), 'utf8');
      assert.equal(code.includes('localStorage'), false, `${rel} must not use localStorage`);
      assert.equal(code.includes('sessionStorage'), false, `${rel} must not use sessionStorage`);
    }
  });

  it('5. starts Steps 1, 2, and 3 cleanly without pre-selected dropdowns, employment, EMI/amount, or skipped OTP', () => {
    const initial = validationMod.INITIAL_CUSTOMER_APPLICATION;
    assert.equal(initial.productType, '');
    assert.equal(initial.purpose, '');
    assert.equal(initial.employment, '');
    assert.equal(initial.experience, '');
    assert.equal(initial.emi, '');
    assert.equal(initial.amount, '');

    const step2Validation = validationMod.validateCustomerStep(2, initial);
    assert.equal(step2Validation.isValid, false);
    assert.ok(step2Validation.errors.productType);
    assert.ok(step2Validation.errors.purpose);

    const step3Validation = validationMod.validateCustomerStep(3, initial);
    assert.equal(step3Validation.isValid, false);
    assert.ok(step3Validation.errors.employment);
    assert.ok(step3Validation.errors.experience);
    assert.ok(step3Validation.errors.emi);
    assert.ok(step3Validation.errors.amount);

    const step2Html = renderToStaticMarkup(
      React.createElement(Step2Mod.default, {
        formData: initial,
        verifiedMobile: '9876543210',
        errors: {},
        onFieldChange: () => {},
        onFieldBlur: () => {},
      })
    );
    assert.ok(step2Html.includes('Select loan product'));
    assert.ok(step2Html.includes('Select loan purpose'));

    const step3Html = renderToStaticMarkup(
      React.createElement(Step3Mod.default, {
        formData: initial,
        errors: {},
        onFieldChange: () => {},
        onFieldBlur: () => {},
      })
    );
    assert.ok(step3Html.includes('Select work / business vintage'));
    assert.doesNotMatch(step3Html, /type="radio"[^>]*checked=""/);
    assert.equal(step3Html.includes('value="300000"'), false);

    // Existing customer session must NOT bypass Step 1 OTP on fresh Apply visit
    const freshStep1Html = renderToStaticMarkup(
      React.createElement(
        CustomerAuthContext.Provider,
        {
          value: {
            customer: { mobile: '9876543210', mobileVerified: true },
            isAuthenticated: true,
            isCheckingAuth: false,
          },
        },
        React.createElement(Step1Mod.default, {
          initialMobile: '',
          allowAuthenticatedSessionSkip: false,
        })
      )
    );
    assert.match(freshStep1Html, /Send Verification OTP/);
    assert.equal(freshStep1Html.includes('OTP Session Active'), false);
    assert.equal(freshStep1Html.includes('value="9876543210"'), false);
  });
});
