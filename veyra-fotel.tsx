// Veyra fotel — külön OWNER menü a Profil menüből. Nem OWNER nem látja, nem éri el:
// a menüpont csak role='owner' esetén jelenik meg, a képernyő maga is OWNER-ellenőrzést végez.
import VorqiOwner from './vorqi-owner';
export default function VeyraFotel() { return <VorqiOwner view="fotel" />; }
