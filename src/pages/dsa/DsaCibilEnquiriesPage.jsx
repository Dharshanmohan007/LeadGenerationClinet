import DsaLayout from '../../components/dsa/layout/DsaLayout';
import EnquiryTableModule from '../../components/dsa/enquiries/EnquiryTableModule';
import { buildStandardEnquiryColumns } from '../../components/dsa/enquiries/standardEnquiryColumns';

export default function DsaCibilEnquiriesPage() {
  const columns = buildStandardEnquiryColumns();

  return (
    <DsaLayout
      pageTitle="CIBIL Enquiries"
      pageSubtitle="Dedicated management workspace for CIBIL-sourced loan enquiries"
    >
      <EnquiryTableModule
        source="cibil"
        title="CIBIL Enquiries"
        description="Manage CIBIL-sourced personal loan leads. This module is connected to GET/PATCH /api/dsa/enquiries/cibil and awaits external CIBIL ingestion."
        emptyTitle="No CIBIL Enquiries Recorded"
        emptyDescription="No CIBIL enquiry records exist in MongoDB yet. Once your CIBIL enquiry ingestion pipeline writes to the CibilEnquiry collection, records will appear here automatically."
        columns={columns}
      />
    </DsaLayout>
  );
}
