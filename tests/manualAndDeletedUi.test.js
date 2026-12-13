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

let viteServer;
let AuthContext;
let AppRoutes;
let USER_ROLES;
let buildStandardEnquiryColumns;
let ManualEnquiryModal;
let PermanentDeleteConfirmModal;
let seoMetadata;
let usePageTracking;

const EXPECTED_COLUMN_ORDER = [
  'Customer Name',
  'Status',
  'Mobile',
  'City',
  'Monthly Income',
  'Company / Business',
  'Loan Amount',
  'Employment',
  'Purpose',
  'Submitted Date',
];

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
  const routesModule = await viteServer.ssrLoadModule('/src/routes/AppRoutes.jsx');
  AppRoutes = routesModule.default;
  await routesModule.preloadAppRoutes();
  ({ USER_ROLES } = await viteServer.ssrLoadModule('/src/constants/roles.js'));
  ({ buildStandardEnquiryColumns } = await viteServer.ssrLoadModule(
    '/src/components/dsa/enquiries/standardEnquiryColumns.jsx'
  ));
  ({ default: ManualEnquiryModal } = await viteServer.ssrLoadModule(
    '/src/components/dsa/enquiries/ManualEnquiryModal.jsx'
  ));
  ({ default: PermanentDeleteConfirmModal } = await viteServer.ssrLoadModule(
    '/src/components/dsa/enquiries/PermanentDeleteConfirmModal.jsx'
  ));
  seoMetadata = await viteServer.ssrLoadModule('/src/config/seoMetadata.js');
  usePageTracking = await viteServer.ssrLoadModule('/src/hooks/usePageTracking.js');
});

after(async () => {
  if (viteServer) {
    await viteServer.close();
  }
});

function renderDsaRoute(routePath, authOverride = {}) {
  const dsaAuth = {
    user: { _id: '1', name: 'DSA User', email: 'dsa@muktiva.in', role: USER_ROLES.DSA },
    role: USER_ROLES.DSA,
    isAuthenticated: true,
    isCheckingAuth: false,
    sessionExpired: false,
    isDsa: true,
    isSuperAdmin: false,
    loginDsa: async () => null,
    loginSuperAdmin: async () => null,
    logout: async () => {},
    checkSession: async () => {},
    clearSessionExpired: () => {},
    ...authOverride,
  };

  return renderToStaticMarkup(
    React.createElement(
      MemoryRouter,
      { initialEntries: [routePath] },
      React.createElement(
        AuthContext.Provider,
        { value: dsaAuth },
        React.createElement(AppRoutes)
      )
    )
  );
}

describe('Manual Enquiry, Deleted Enquiry & Standardized Table Column Order', () => {
  it('enforces the exact 11-column header order across all 5 enquiry modules', () => {
    const activeColumns = buildStandardEnquiryColumns();
    const deletedColumns = buildStandardEnquiryColumns({
      readOnlyStatus: true,
      showOriginalSourceBadge: true,
    });

    assert.deepEqual(
      activeColumns.map((col) => col.label),
      EXPECTED_COLUMN_ORDER
    );
    assert.deepEqual(
      deletedColumns.map((col) => col.label),
      EXPECTED_COLUMN_ORDER
    );

    const tableSource = fs.readFileSync(
      path.join(CLIENT_ROOT, 'src/components/dsa/enquiries/EnquiryTableModule.jsx'),
      'utf8'
    );
    assert.ok(tableSource.includes('Actions'));

    for (const pageFile of [
      'DsaWebsiteEnquiriesPage.jsx',
      'DsaCibilEnquiriesPage.jsx',
      'DsaBankRejectedEnquiriesPage.jsx',
      'DsaManualEnquiriesPage.jsx',
      'DsaDeletedEnquiriesPage.jsx',
    ]) {
      const content = fs.readFileSync(
        path.join(CLIENT_ROOT, 'src/pages/dsa', pageFile),
        'utf8'
      );
      assert.ok(
        content.includes('buildStandardEnquiryColumns'),
        `${pageFile} must use buildStandardEnquiryColumns`
      );
    }
  });

  it('renders Manual Enquiry and Deleted Enquiry sidebar tabs, pages, filters, and Add Enquiry button cleanly', () => {
    const manualHtml = renderDsaRoute('/dsa/enquiries/manual');
    assert.ok(manualHtml.includes('Manual Enquiry'));
    assert.ok(manualHtml.includes('Add Enquiry'));
    assert.ok(manualHtml.includes('Active Leads'));
    assert.ok(manualHtml.includes('Filters'));
    assert.ok(manualHtml.includes('href="/dsa/enquiries/manual"'));
    assert.ok(manualHtml.includes('href="/dsa/enquiries/deleted"'));

    const deletedHtml = renderDsaRoute('/dsa/enquiries/deleted');
    assert.ok(deletedHtml.includes('Deleted Enquiry'));
    assert.ok(deletedHtml.includes('Total Deleted'));
    assert.ok(deletedHtml.includes('From Manual'));

    // Unauthenticated & Super Admin role isolation
    const unauthHtml = renderDsaRoute('/dsa/enquiries/manual', {
      isAuthenticated: false,
      user: null,
      role: null,
      isDsa: false,
    });
    assert.ok(!unauthHtml.includes('Add Enquiry'));

    const superToDeletedHtml = renderDsaRoute('/dsa/enquiries/deleted', {
      user: { _id: '2', name: 'Super Admin', role: USER_ROLES.SUPER_ADMIN },
      role: USER_ROLES.SUPER_ADMIN,
      isDsa: false,
      isSuperAdmin: true,
    });
    assert.ok(superToDeletedHtml.includes('Portal Access Denied'));
  });

  it('renders the 3-step ManualEnquiryModal and PermanentDeleteConfirmModal cleanly', () => {
    const modalHtml = renderToStaticMarkup(
      React.createElement(
        MemoryRouter,
        null,
        React.createElement(ManualEnquiryModal, {
          onClose: () => {},
          onCreated: () => {},
        })
      )
    );
    assert.ok(modalHtml.includes('Add Manual Personal Loan Enquiry'));
    assert.ok(modalHtml.includes('Step 1: Personal Details'));
    assert.ok(modalHtml.includes('Full Name'));
    assert.ok(modalHtml.includes('Mobile Number'));

    const deleteModalHtml = renderToStaticMarkup(
      React.createElement(PermanentDeleteConfirmModal, {
        enquiry: {
          _id: '507f1f77bcf86cd799439021',
          name: 'Test Customer',
          referenceId: 'LF-20261213-TEST0001',
          mobile: '9876543210',
        },
        isDeleting: false,
        onCancel: () => {},
        onConfirm: () => {},
      })
    );
    assert.ok(deleteModalHtml.includes('Delete Enquiry Permanently?'));
    assert.ok(deleteModalHtml.includes('OK, Delete Permanently'));
    assert.ok(deleteModalHtml.includes('Test Customer'));
  });

  it('registers manual and deleted DSA routes in SEO metadata, page tracking, and vercel.json rewrites', () => {
    assert.equal(seoMetadata.getRouteMetadata('/dsa/enquiries/manual').robots, 'noindex, nofollow');
    assert.equal(seoMetadata.getRouteMetadata('/dsa/enquiries/deleted').robots, 'noindex, nofollow');
    assert.equal(
      usePageTracking.classifyRoute('/dsa/enquiries/manual', '', USER_ROLES.DSA).title,
      'MUKTIVA | Manual Enquiry'
    );
    assert.equal(
      usePageTracking.classifyRoute('/dsa/enquiries/deleted', '', USER_ROLES.DSA).title,
      'MUKTIVA | Deleted Enquiry'
    );

    const vercelJson = JSON.parse(
      fs.readFileSync(path.join(CLIENT_ROOT, 'vercel.json'), 'utf8')
    );
    assert.ok(vercelJson.rewrites.some((r) => r.source === '/dsa/enquiries/manual'));
    assert.ok(vercelJson.rewrites.some((r) => r.source === '/dsa/enquiries/deleted'));
  });
});
