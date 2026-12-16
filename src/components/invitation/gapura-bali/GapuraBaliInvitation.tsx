import TamanKertasInvitation, { TamanKertasCover } from "../taman-kertas/TamanKertasInvitation";
import type { ComponentProps } from "react";
import "./gapura-bali.css";

export const GapuraBaliCover = (props: ComponentProps<typeof TamanKertasCover>) => <TamanKertasCover {...props} scene="gapura-bali" />;

export default function GapuraBaliInvitation(props: ComponentProps<typeof TamanKertasInvitation>) {
  return <TamanKertasInvitation {...props} scene="gapura-bali" />;
}
