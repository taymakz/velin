import {
  BankBlubankColor,
  BankDeyColor,
  BankEghtesadNovinColor,
  BankGardeshgariColor,
  BankGhavaminColor,
  BankHekmatColor,
  BankIranZaminColor,
  BankKarafarinColor,
  BankKeshavarziColor,
  BankKhavarMianehColor,
  BankMaskanColor,
  BankMehrIranColor,
  BankMelallColor,
  BankMellatColor,
  BankMelliColor,
  BankParsianColor,
  BankPasargadColor,
  BankPostbankColor,
  BankRefahColor,
  BankResalatColor,
  BankSaderatColor,
  BankSamanColor,
  BankSarmayehColor,
  BankSepahColor,
  BankShahrColor,
  BankSinaColor,
  BankTejaratColor,
  BankToseeSaderatColor,
  BankToseeTaavonColor,
} from "@persianlabs/icons/react"
import { Landmark } from "lucide-react"
import * as React from "react"

import type { IranianBankId } from "@workspace/ui/lib/iranian-bank"
import { cn } from "@workspace/ui/lib/utils"

type LogoComponent = React.ComponentType<{ className?: string }>

const logos: Record<IranianBankId, LogoComponent> = {
  blubank: BankBlubankColor,
  dey: BankDeyColor,
  eghtesad_novin: BankEghtesadNovinColor,
  gardeshgari: BankGardeshgariColor,
  ghavvamin: BankGhavaminColor,
  hekmat: BankHekmatColor,
  iranzamin: BankIranZaminColor,
  kar_afarin: BankKarafarinColor,
  keshavarzi: BankKeshavarziColor,
  khavarmianeh: BankKhavarMianehColor,
  maskan: BankMaskanColor,
  mehr_e_iranian: BankMehrIranColor,
  meli: BankMelallColor,
  mellat: BankMellatColor,
  melli: BankMelliColor,
  parsian: BankParsianColor,
  pasargad: BankPasargadColor,
  post_bank: BankPostbankColor,
  refah: BankRefahColor,
  resalat: BankResalatColor,
  saderat: BankSaderatColor,
  saman: BankSamanColor,
  sarmayeh: BankSarmayehColor,
  sepah: BankSepahColor,
  shahr: BankShahrColor,
  sina: BankSinaColor,
  tejarat: BankTejaratColor,
  tosee_saderat: BankToseeSaderatColor,
  tosee_taavon: BankToseeTaavonColor,
}

/** Brand mark for an Iranian bank (by `iranianBanks` id). Falls back to a
    generic bank glyph for unknown ids so a missing logo never blanks. */
export function BankLogo({
  bankId,
  className,
}: {
  bankId: string | null | undefined
  className?: string
}) {
  const Logo = (bankId ? logos[bankId as IranianBankId] : undefined) ?? null
  if (!Logo) {
    return (
      <Landmark
        aria-hidden="true"
        className={cn("size-5 shrink-0 text-muted-foreground", className)}
      />
    )
  }
  return (
    <Logo aria-hidden="true" className={cn("size-5 shrink-0", className)} />
  )
}
