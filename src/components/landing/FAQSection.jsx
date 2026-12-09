import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { getPartnerNoticeConfig } from '../../utils/partnerNotice';

export default function FAQSection() {
  const [openIndex, setOpenIndex] = useState(0);
  const partnerNotice = getPartnerNoticeConfig();

  const faqs = [
    {
      question: 'How does the MUKTIVA personal loan enquiry process work?',
      answer:
        'You verify your mobile number via OTP, complete three clear information steps (personal details, financial details, and credit bureau consent/PAN notice), review every field, and submit voluntarily. Once saved by our server, you receive an official reference ID immediately.',
    },
    {
      question: 'Does submitting an enquiry guarantee loan approval?',
      answer:
        'No. MUKTIVA is an enquiry and referral platform, not a bank or lending institution. Loan eligibility, document verification, interest rates, tenure, and final loan approval are determined independently by the relevant lending partner.',
    },
    {
      question: 'Do I need to pay any fee to submit an enquiry?',
      answer:
        'No. Submitting a personal loan enquiry through MUKTIVA is completely free for applicants.',
    },
    {
      question:
        'Can I submit an enquiry if I need CIBIL score guidance or had a previous bank rejection?',
      answer:
        'Yes. Salaried and self-employed applicants exploring personal loan options after a bank rejection or seeking guidance around CIBIL readiness can share their requirements through MUKTIVA. Live credit bureau checks happen only when an authorised bureau API integration is active and separate bureau consent is granted.',
    },
    {
      question: 'When and why do I upload documents in the Document Centre?',
      answer:
        'You do not upload identity or income documents automatically during submission. If our review team determines your enquiry is suitable for further assessment, they request only the specific documents required, unlocking secure private upload inside your Customer Portal.',
    },
    {
      question: 'Who may contact me after I submit an enquiry?',
      answer: partnerNotice.isConfigured
        ? `Our MUKTIVA team or our authorized lending/distribution partner (${partnerNotice.partnerName}) may contact you on the verified mobile number you provide to discuss your enquiry and explain potential next steps, as described in our Privacy Policy.`
        : 'Our MUKTIVA team or the relevant authorized lending/distribution partner described in our Privacy Policy may contact you on the verified mobile number you provide to discuss your enquiry and explain potential next steps.',
    },
  ];

  function toggleItem(index) {
    setOpenIndex((current) => (current === index ? -1 : index));
  }

  return (
    <section
      id="faq"
      className="border-t border-[#E5EDF7] bg-white py-16 sm:py-20"
    >
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#1558D6] sm:text-sm">
            Frequently Asked Questions
          </p>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-[#102B68] sm:text-4xl">
            Important Things to Know Before Submitting
          </h2>
          <p className="mt-3 text-base text-[#52627E]">
            Clear answers on OTP verification, consent separation, post-review
            document uploads, and what happens next.
          </p>
        </div>

        <div className="mt-10 space-y-3">
          {faqs.map((faq, index) => {
            const isOpen = openIndex === index;
            const panelId = `faq-panel-${index}`;
            const buttonId = `faq-button-${index}`;

            return (
              <div
                key={faq.question}
                className="overflow-hidden rounded-2xl border border-[#E5EDF7] bg-[#F7FAFF] transition-colors"
              >
                <h3>
                  <button
                    id={buttonId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => toggleItem(index)}
                    className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left text-base font-extrabold text-[#102B68] hover:bg-white sm:px-6 sm:py-5"
                  >
                    <span>{faq.question}</span>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-[#52627E] transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-[#1558D6]' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                </h3>
                {isOpen && (
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={buttonId}
                    className="border-t border-[#E5EDF7] bg-white px-5 py-4 text-sm leading-relaxed text-[#52627E] sm:px-6"
                  >
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
