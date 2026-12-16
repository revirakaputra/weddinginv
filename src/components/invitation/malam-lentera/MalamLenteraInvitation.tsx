import TamanKertasInvitation, { TamanKertasCover } from "../taman-kertas/TamanKertasInvitation";
import type { ComponentProps } from "react";
import "./malam-lentera.css";

export const MalamLenteraCover = (props: ComponentProps<typeof TamanKertasCover>) => <TamanKertasCover {...props} scene="malam-lentera" />;

export default function MalamLenteraInvitation(props: ComponentProps<typeof TamanKertasInvitation>) {
  return <TamanKertasInvitation {...props} scene="malam-lentera" />;
}
