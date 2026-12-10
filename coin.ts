/** Client deliberately has no balance mutation function. */
export type CoinPackage = { id:string; coins:number; priceMinor:number; currency:"EUR"; discount?:string };
export const coinPackages:CoinPackage[] = [
 {id:"starter",coins:100,priceMinor:119,currency:"EUR"},
 {id:"plus",coins:550,priceMinor:549,currency:"EUR",discount:"-10%"},
 {id:"creator",coins:1200,priceMinor:1099,currency:"EUR",discount:"-15%"},
 {id:"pro",coins:2500,priceMinor:2199,currency:"EUR",discount:"-20%"}
];
// Purchases and gifts must be verified and committed by a trusted server.
