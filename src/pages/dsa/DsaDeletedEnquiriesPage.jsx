import DsaLayout from '../../components/dsa/layout/DsaLayout';
import EnquiryTableModule from '../../components/dsa/enquiries/EnquiryTableModule';
import { buildStandardEnquiryColumns } from '../../components/dsa/enquiries/standardEnquiryColumns';

export default function DsaDeletedEnquiriesPage() {
  const columns = buildStandardEnquiryColumns({
    readOnlyStatus: true,
    showOriginalSourceBadge: true,
  });

  return (
    <DsaLayout
      pageTitle="Deleted Enquiry"
      pageSubtitle="Recover deleted enquiries back to their respective tables or delete permanently"
    >
      <EnquiryTableModule
        source="deleted"
        title="Deleted Enquiry"
        description="Enquiries deleted from Website, CIBIL, Bank Rejected, or Manual Enquiries are held here until recovered or permanently deleted."
        emptyTitle="No Deleted Enquiries"
        emptyDescription="Records deleted from any enquiry module will appear here for recovery or permanent deletion."
        columns={columns}
      />
    </DsaLayout>
  );
}
