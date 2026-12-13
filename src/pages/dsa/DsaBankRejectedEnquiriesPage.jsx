import DsaLayout from '../../components/dsa/layout/DsaLayout';
import EnquiryTableModule from '../../components/dsa/enquiries/EnquiryTableModule';
import { buildStandardEnquiryColumns } from '../../components/dsa/enquiries/standardEnquiryColumns';

export default function DsaBankRejectedEnquiriesPage() {
  const columns = buildStandardEnquiryColumns();

  return (
    <DsaLayout
      pageTitle="Bank Rejected Enquiries"
      pageSubtitle="Leads referred from bank rejection workflows for alternative partner matching"
    >
      <EnquiryTableModule
        source="bank_rejected"
        title="Bank Rejected Enquiries"
        description="Manage leads redirected after bank rejections. Connected to GET/PATCH /api/dsa/enquiries/bank-rejected and ready for external integration."
        emptyTitle="No Bank Rejected Enquiries Recorded"
        emptyDescription="No bank-rejected enquiry records exist in MongoDB yet. Once your bank-rejection pipeline writes to the BankRejectedEnquiry collection, records will display here."
        columns={columns}
      />
    </DsaLayout>
  );
}
