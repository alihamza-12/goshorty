export type CustomerQuoteProfile={id:string;fullName:string;firstName:string;lastName:string;title?:string;occupation?:string;dateOfBirth:string;email:string;phone:string;drivingLicenceNumber:string;address:{line1:string;line2:string;city:string;postcode:string}};
export function customerPrefill(p:CustomerQuoteProfile){
 const names=p.fullName.trim().split(/\s+/).filter(Boolean);
 const first=p.firstName||names[0]||'',last=p.lastName||names.slice(1).join(' ');
 const dob=/^\d{4}-\d{2}-\d{2}$/.test(p.dateOfBirth)?`${p.dateOfBirth.slice(8,10)}/${p.dateOfBirth.slice(5,7)}/${p.dateOfBirth.slice(0,4)}`:'';
 const address1=[p.address.line1,p.address.line2].filter(Boolean).join(', '),town=p.address.city,postcode=p.address.postcode;
 const licence=p.drivingLicenceNumber.toUpperCase().replace(/\s/g,'');const parts=[licence.slice(0,5),licence.slice(5,11),licence.slice(11)];
 // NI's eight numeric characters are used only to select the existing field layout.
 // The stored licence is never accepted/rejected as valid by this mapping.
 const ni=/^\d{8}$/.test(licence);
 return {driver:{...(['Mr','Mrs','Miss','Ms'].includes(p.title||'')?{title:p.title}:{}),...(p.occupation?{occupation:p.occupation}:{}),first,last,dob,address1,town,postcode,addressConfirmed:!!(address1&&town&&postcode),...(licence?(ni?{country:'NI',ukParts:['','',''],licence}:{country:'UK',ukParts:parts,licence}):{})},cover:{email:p.email,confirmEmail:p.email,mobile:p.phone}};
}
