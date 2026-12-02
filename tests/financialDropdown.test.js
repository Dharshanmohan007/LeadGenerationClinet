import assert from 'node:assert/strict';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLIENT_ROOT = path.resolve(__dirname, '..');

let viteServer;
let CustomSelect;
let FinancialDetails;
let INITIAL_ENQUIRY_DATA;

before(async () => {
  const viteConfig = (await import(new URL('../vite.config.js', import.meta.url).href))
    .default;

  viteServer = await createServer({
    root: CLIENT_ROOT,
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
    logLevel: 'silent',
    configFile: false,
    plugins: viteConfig.plugins,
  });

  ({ default: CustomSelect } = await viteServer.ssrLoadModule(
    '/src/components/common/CustomSelect.jsx'
  ));
  ({ default: FinancialDetails } = await viteServer.ssrLoadModule(
    '/src/components/enquiry/FinancialDetails.jsx'
  ));
  ({ INITIAL_ENQUIRY_DATA } = await viteServer.ssrLoadModule(
    '/src/utils/enquiryValidation.js'
  ));
});

after(async () => {
  if (viteServer) {
    await viteServer.close();
  }
});

describe('CustomSelect component', () => {
  it('renders an accessible combobox trigger, hidden named input, and placeholder by default', () => {
    const html = renderToStaticMarkup(
      React.createElement(CustomSelect, {
        id: 'sample-select',
        name: 'sample',
        value: '',
        options: ['Option A', 'Option B'],
        placeholder: 'Choose one',
      })
    );

    assert.doesNotMatch(html, /<select\b/i);
    assert.match(html, /<button[^>]*id="sample-select"[^>]*role="combobox"/);
    assert.match(html, /aria-expanded="false"/);
    assert.match(html, /aria-haspopup="listbox"/);
    assert.match(html, /aria-controls="sample-select-listbox"/);
    assert.match(html, /<input type="hidden" name="sample" value=""\/>/);
    assert.match(html, /Choose one/);
  });

  it('supports object options, selected label display, disabled state, and error accessibility attributes', () => {
    const html = renderToStaticMarkup(
      React.createElement(CustomSelect, {
        id: 'purpose-select',
        name: 'purpose',
        value: 'medical',
        options: [
          { value: 'personal', label: 'Personal expenses' },
          { value: 'medical', label: 'Medical expenses' },
        ],
        hasError: true,
        ariaDescribedBy: 'purpose-select-error',
        disabled: true,
      })
    );

    assert.match(html, /Medical expenses/);
    assert.match(html, /aria-invalid="true"/);
    assert.match(html, /aria-describedby="purpose-select-error"/);
    assert.match(html, /disabled=""/);
    assert.match(html, /<input type="hidden" name="purpose" value="medical"\/>/);
  });
});

describe('Step 2 FinancialDetails custom dropdown integration', () => {
  it('uses CustomSelect instead of native select for Total work experience and Loan Purpose', () => {
    const html = renderToStaticMarkup(
      React.createElement(FinancialDetails, {
        formData: {
          ...INITIAL_ENQUIRY_DATA,
          employmentType: 'Salaried',
          experience: '',
          purpose: 'Personal expenses',
        },
        errors: {},
        onFieldChange: () => {},
        onFieldBlur: () => {},
      })
    );

    assert.doesNotMatch(html, /<select\b/i);
    assert.match(html, /<label for="enquiry-experience"/);
    assert.match(html, /<button[^>]*id="enquiry-experience"[^>]*role="combobox"/);
    assert.match(html, /Select work experience/);
    assert.match(html, /<input type="hidden" name="experience" value=""\/>/);

    assert.match(html, /<label for="enquiry-purpose"/);
    assert.match(html, /<button[^>]*id="enquiry-purpose"[^>]*role="combobox"/);
    assert.match(html, /Personal expenses/);
    assert.match(html, /<input type="hidden" name="purpose" value="Personal expenses"\/>/);
  });

  it('wires validation error states and aria attributes through both custom dropdowns', () => {
    const html = renderToStaticMarkup(
      React.createElement(FinancialDetails, {
        formData: {
          ...INITIAL_ENQUIRY_DATA,
          employmentType: 'Salaried',
          experience: '',
          purpose: '',
        },
        errors: {
          experience: 'Please select your total work experience.',
          purpose: 'Please select your loan purpose.',
        },
        onFieldChange: () => {},
        onFieldBlur: () => {},
      })
    );

    assert.match(
      html,
      /<button[^>]*id="enquiry-experience"[^>]*aria-invalid="true"[^>]*aria-describedby="enquiry-experience-error"/
    );
    assert.match(html, /Please select your total work experience\./);

    assert.match(
      html,
      /<button[^>]*id="enquiry-purpose"[^>]*aria-invalid="true"[^>]*aria-describedby="enquiry-purpose-error"/
    );
    assert.match(html, /Please select your loan purpose\./);
  });
});
