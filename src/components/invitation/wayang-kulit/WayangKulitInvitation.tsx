import TamanKertasInvitation, { TamanKertasCover } from "../taman-kertas/TamanKertasInvitation";
import type { ComponentProps } from "react";
import "./wayang-kulit.css";

export const WayangKulitCover = (props: ComponentProps<typeof TamanKertasCover>) => <TamanKertasCover {...props} scene="wayang-kulit" />;

export default function WayangKulitInvitation(props: ComponentProps<typeof TamanKertasInvitation>) {
  return <TamanKertasInvitation {...props} scene="wayang-kulit" />;
}
