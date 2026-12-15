import { Fragment } from "react";
import type { ChainStepsProps } from "./records.types";

/** Figma V6/Who pays and who approved (19): the fund and the people who approved and carry out the work, in order. */
export function ChainSteps({ steps }: ChainStepsProps) {
  return (
    <ol className="flex flex-col">
      {steps.map((step, i) => (
        <Fragment key={step.label}>
          {i > 0 && <li aria-hidden="true" className="ml-5 h-3 w-0.75 bg-icon-accent" />}
          <li className="rounded-[18px] border-2 border-border bg-card px-3 py-2.5 desk:min-h-17">
            <span className="block text-caption font-bold text-emphasis">{step.label}</span>
            <span className="mt-1 block text-row-title">{step.value}</span>
          </li>
        </Fragment>
      ))}
    </ol>
  );
}
