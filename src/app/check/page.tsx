import type { Metadata } from "next";
import { Wizard } from "@/components/questionnaire/wizard";

export const metadata: Metadata = {
  title: "Home energy check",
  description:
    "Twelve questions about your home, then the supports you may qualify for, what each job costs and the order to do it in.",
};

export default function CheckPage() {
  return (
    <div className="mx-auto w-full max-w-[1240px] px-5 py-10 sm:px-8 sm:py-16">
      <div className="max-w-2xl">
        <p className="label">Home energy check</p>
        <h1 className="mt-4 max-w-[18ch] text-[2rem] leading-[0.98] text-ink sm:text-[2.8rem]">
          Twelve questions, then the plan.
        </h1>
        <p className="mt-4 text-[0.95rem] leading-relaxed text-muted">
          No account and no charge. Answers stay in this browser, and you can
          stop and come back to this device at any point.
        </p>
      </div>

      <div className="mt-10 sm:mt-12">
        <Wizard />
      </div>
    </div>
  );
}
