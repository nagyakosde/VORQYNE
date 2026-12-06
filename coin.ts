/** Client deliberately has no balance mutation function. */
export type CoinPackage = { id:string; coins:number; priceMinor:number; currency:"EUR" };
export const coinPackages:CoinPackage[] = [
 {id:"starter",coins:100,priceMinor:99,currency:"EUR"},
 {id:"plus",coins:500,priceMinor:499,currency:"EUR"},
 {id:"creator",coins:1000,priceMinor:999,currency:"EUR"},
 {id:"pro",coins:5000,priceMinor:3999,currency:"EUR"}
];
// Purchases and gifts must be verified and committed by a trusted server.
