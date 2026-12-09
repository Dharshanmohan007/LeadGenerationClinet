import { ArrowRight, FileCheck2 } from 'lucide-react';
import Button from '../common/Button';

export default function FinalCTA() {
  return (
    <section className="bg-[#F7FAFF] py-14 sm:py-18">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-[22px] bg-[#102B68] px-6 py-9 text-white shadow-[0_18px_55px_rgba(16,43,104,0.18)] sm:px-10 sm:py-11 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Ready to start or check your loan application?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#dce8ff] sm:text-base">
              Submit your verified personal loan enquiry in 3 steps after quick
              mobile verification — zero platform fee and no obligation to proceed.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-3">
            <Button to="/customer/login" variant="yellow" size="lg">
              <FileCheck2 className="h-5 w-5" aria-hidden="true" />
              Track Application
            </Button>
            <Button to="/apply" size="lg">
              Apply Now
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
