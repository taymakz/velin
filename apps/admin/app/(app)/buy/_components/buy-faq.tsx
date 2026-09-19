"use client"

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@workspace/ui/components/accordion"

import { BUY_FAQS } from "../_content/faqs"

/** FAQ accordion for the /buy page - questions and draft answers live in
    `_content/faqs.ts` so they can be reviewed without touching markup. */
export function BuyFaq() {
  return (
    <div className="rounded-xl bg-card px-4 shadow-xs">
      {/* Base UI accordion: no `collapsible`/`type` props (items toggle
          independently); the initial open item is an array value. */}
      <Accordion defaultValue={["faq-0"]}>
        {BUY_FAQS.map((faq, index) => (
          <AccordionItem key={faq.question} value={`faq-${index}`}>
            <AccordionTrigger className="text-start text-sm">
              {faq.question}
            </AccordionTrigger>
            <AccordionContent className="text-sm text-muted-foreground">
              {faq.answer}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  )
}
