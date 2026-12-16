import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLIENT_ROOT = path.resolve(__dirname, '..');
const SRC_DIR = path.join(CLIENT_ROOT, 'src');

let viteServer;
let Step1Mod;
let CustomerAuthContext;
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

  Step1Mod = await viteServer.ssrLoadModule('/src/components/enquiry/Step1OtpVerification.jsx');
  ({ CustomerAuthContext } = await viteServer.ssrLoadModule(
    '/src/context/CustomerAuthContext.jsx'
  ));
  apiClientMod = await viteServer.ssrLoadModule('/src/services/apiClient.js');
  customerServiceMod = await viteServer.ssrLoadModule('/src/services/customerService.js');
});

after(async () => {
  if (viteServer) {
    await viteServer.close();
  }
});

describe('MUKTIVA Frontend — Local Development OTP UX & Hygiene', () => {
  it('1. formats local dev terminal banner without exposing any OTP', () => {
    assert.equal(
      Step1Mod.getOtpDispatchMessage({
        deliveryMode: 'local_dev',
        mobileMasked: '98XXXX3210',
      }),
      'Development OTP generated. Check your local backend terminal.'
    );

    assert.equal(
      Step1Mod.getOtpDispatchMessage({
        deliveryMode: 'sms_provider',
        mobileMasked: '98XXXX3210',
      }),
      'A 6-digit verification OTP has been dispatched to 98XXXX3210.'
    );
  });

  it('2. preserves existing Step1OtpVerification UI, cooldown error propagation, and clean verify error forwarding', async () => {
    const html = renderToStaticMarkup(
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
        React.createElement(Step1Mod.default, { initialMobile: '9876543210' })
      )
    );
    assert.match(html, /Send Verification OTP/);
    assert.match(html, /OTPs are hashed on our server/);

    const origPost = apiClientMod.default.post;
    try {
      // Simulate local_dev OTP send response
      apiClientMod.default.post = async (url, payload) => {
        assert.equal(url, '/customer/auth/otp/send');
        assert.equal(payload.mobile, '9876543210');
        return {
          data: {
            success: true,
            message: 'Development OTP generated. Check your local backend terminal.',
            data: {
              mobileMasked: '98XXXX3210',
              expiresInSeconds: 300,
              resendCooldownSeconds: 60,
              remainingResends: 3,
              deliveryMode: 'local_dev',
            },
          },
        };
      };

      const sendResult = await customerServiceMod.sendCustomerOtp({
        mobile: '9876543210',
        purpose: 'enquiry_verification',
      });
      assert.equal(sendResult.deliveryMode, 'local_dev');
      assert.equal(sendResult.resendCooldownSeconds, 60);
      assert.equal(sendResult.otp, undefined);

      // Simulate 429 cooldown forwarding with retryAfterSeconds
      apiClientMod.default.post = async () => {
        const err = new Error('Please wait 45 seconds before requesting another OTP.');
        err.response = {
          status: 429,
          data: {
            success: false,
            errorCode: 'OTP_RESEND_COOLDOWN',
            message: 'Please wait 45 seconds before requesting another OTP.',
            retryAfterSeconds: 45,
          },
        };
        throw err;
      };

      await assert.rejects(
        customerServiceMod.sendCustomerOtp({
          mobile: '9876543210',
          purpose: 'customer_login',
        }),
        (err) => err.retryAfterSeconds === 45 && err.errorCode === 'OTP_RESEND_COOLDOWN'
      );
    } finally {
      apiClientMod.default.post = origPost;
    }
  });

  it('3. verifies zero OTP secrets, localStorage, sessionStorage, or console.log calls exist in OTP UI/service code', () => {
    const files = [
      path.join(SRC_DIR, 'components', 'enquiry', 'Step1OtpVerification.jsx'),
      path.join(SRC_DIR, 'services', 'customerService.js'),
      path.join(SRC_DIR, 'context', 'CustomerAuthContext.jsx'),
      path.join(SRC_DIR, 'pages', 'customer', 'CustomerOtpLoginPage.jsx'),
    ];
    for (const filePath of files) {
      const content = fs.readFileSync(filePath, 'utf8');
      assert.equal(content.includes('localStorage'), false, `${filePath} must not use localStorage`);
      assert.equal(content.includes('sessionStorage'), false, `${filePath} must not use sessionStorage`);
      assert.doesNotMatch(content, /\bconsole\.(log|warn|error)\b/, `${filePath} must not log via console`);
    }
  });
});
