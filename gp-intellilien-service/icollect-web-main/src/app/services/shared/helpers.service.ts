import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class HelpersService {
  constructor() {}

  clonedWindow = window as any;
  defaultAutoClose = '5000'

  triggerToast(message: string, title: string = 'Notification', type: 'error' | 'success' | 'warning' | 'info' = 'success', autoClose: string = this.defaultAutoClose): void {

    const defaultMessage =
      type === 'error'
        ? 'Please check your internet connection and try again. If the problem continues, contact support for assistance.'
        : 'Operation Successful';

    if (this.clonedWindow.UIhub) {
      this.clonedWindow.UIhub?.services?.toastService?.triggerToast(`
        <div class="alert alert-${type} bordered no-wrap flex flex-start flex-align-start gap-3" auto-close="${autoClose}">
          <span class="u-icon u-icon-24 text-${type}-normal">${type === 'success' ? 'check-circle' : 'info-circle'}</span>
          <div class="flex no-wrap gap-2 flex-align-start width-100">
            <div class="width-100">
              <span class="title text-${type}-normal">${title}</span>
              ${message || defaultMessage}
              <div class="flex flex-end mt-3">
                <button class="${type} button-small" cancel>Okay</button>
              </div>
            </div>
            <span class="u-icon u-icon-24 text-grey-normal pointer" cancel>multiply</span>
          </div>
        </div>  
      `);
    }
  }

  triggerPopup(selector: string): void {
    if (this.clonedWindow.UIhub) {
      this.clonedWindow.UIhub?.services?.modalService?.triggerPopup(selector);
    }
  }

  closePopup(selector: string): void {
    if (this.clonedWindow.UIhub) {
      this.clonedWindow.UIhub?.services?.modalService?.closePopup(selector);
    }
  }

  triggerDrawer(selector: string): void {
    if (this.clonedWindow.UIhub) {
      this.clonedWindow.UIhub?.services?.modalService?.triggerDrawer(selector);
    }
  }

  getPhoneCodes(): { label: string, value: string, altName: string }[] {
    return [
        {
            "label": "Andorra(+376)",
            "value": "376",
            "altName": "AD(+376)"
        },
        {
            "label": "United Arab Emirates(+971)",
            "value": "971",
            "altName": "AE(+971)"
        },
        {
            "label": "Afghanistan(+93)",
            "value": "93",
            "altName": "AF(+93)"
        },
        {
            "label": "Antigua And Barbuda(+1268)",
            "value": "1268",
            "altName": "AG(+1268)"
        },
        {
            "label": "Anguilla(+1264)",
            "value": "1264",
            "altName": "AI(+1264)"
        },
        {
            "label": "Albania(+355)",
            "value": "355",
            "altName": "AL(+355)"
        },
        {
            "label": "Armenia(+374)",
            "value": "374",
            "altName": "AM(+374)"
        },
        {
            "label": "Netherlands Antilles(+599)",
            "value": "599",
            "altName": "AN(+599)"
        },
        {
            "label": "Angola(+244)",
            "value": "244",
            "altName": "AO(+244)"
        },
        {
            "label": "Antarctica(+672)",
            "value": "672",
            "altName": "AQ(+672)"
        },
        {
            "label": "Argentina(+54)",
            "value": "54",
            "altName": "AR(+54)"
        },
        {
            "label": "American Samoa(+1684)",
            "value": "1684",
            "altName": "AS(+1684)"
        },
        {
            "label": "Austria(+43)",
            "value": "43",
            "altName": "AT(+43)"
        },
        {
            "label": "Australia(+61)",
            "value": "61",
            "altName": "AU(+61)"
        },
        {
            "label": "Aruba(+297)",
            "value": "297",
            "altName": "AW(+297)"
        },
        {
            "label": "Azerbaijan(+994)",
            "value": "994",
            "altName": "AZ(+994)"
        },
        {
            "label": "Bosnia And Herzegovina(+387)",
            "value": "387",
            "altName": "BA(+387)"
        },
        {
            "label": "Barbados(+1246)",
            "value": "1246",
            "altName": "BB(+1246)"
        },
        {
            "label": "Bangladesh(+880)",
            "value": "880",
            "altName": "BD(+880)"
        },
        {
            "label": "Belgium(+32)",
            "value": "32",
            "altName": "BE(+32)"
        },
        {
            "label": "Burkina Faso(+226)",
            "value": "226",
            "altName": "BF(+226)"
        },
        {
            "label": "Bulgaria(+359)",
            "value": "359",
            "altName": "BG(+359)"
        },
        {
            "label": "Bahrain(+973)",
            "value": "973",
            "altName": "BH(+973)"
        },
        {
            "label": "Burundi(+257)",
            "value": "257",
            "altName": "BI(+257)"
        },
        {
            "label": "Benin(+229)",
            "value": "229",
            "altName": "BJ(+229)"
        },
        {
            "label": "Saint Barthelemy(+590)",
            "value": "590",
            "altName": "BL(+590)"
        },
        {
            "label": "Bermuda(+1441)",
            "value": "1441",
            "altName": "BM(+1441)"
        },
        {
            "label": "Brunei Darussalam(+673)",
            "value": "673",
            "altName": "BN(+673)"
        },
        {
            "label": "Bolivia(+591)",
            "value": "591",
            "altName": "BO(+591)"
        },
        {
            "label": "Brazil(+55)",
            "value": "55",
            "altName": "BR(+55)"
        },
        {
            "label": "Bahamas(+1242)",
            "value": "1242",
            "altName": "BS(+1242)"
        },
        {
            "label": "Bhutan(+975)",
            "value": "975",
            "altName": "BT(+975)"
        },
        {
            "label": "Botswana(+267)",
            "value": "267",
            "altName": "BW(+267)"
        },
        {
            "label": "Belarus(+375)",
            "value": "375",
            "altName": "BY(+375)"
        },
        {
            "label": "Belize(+501)",
            "value": "501",
            "altName": "BZ(+501)"
        },
        {
            "label": "Canada(+1)",
            "value": "1",
            "altName": "CA(+1)"
        },
        {
            "label": "Cocos (Keeling) Islands(+61)",
            "value": "61",
            "altName": "CC(+61)"
        },
        {
            "label": "Congo, The Democratic Republic Of The(+243)",
            "value": "243",
            "altName": "CD(+243)"
        },
        {
            "label": "Central African Republic(+236)",
            "value": "236",
            "altName": "CF(+236)"
        },
        {
            "label": "Congo(+242)",
            "value": "242",
            "altName": "CG(+242)"
        },
        {
            "label": "Switzerland(+41)",
            "value": "41",
            "altName": "CH(+41)"
        },
        {
            "label": "Cote D Ivoire(+225)",
            "value": "225",
            "altName": "CI(+225)"
        },
        {
            "label": "Cook Islands(+682)",
            "value": "682",
            "altName": "CK(+682)"
        },
        {
            "label": "Chile(+56)",
            "value": "56",
            "altName": "CL(+56)"
        },
        {
            "label": "Cameroon(+237)",
            "value": "237",
            "altName": "CM(+237)"
        },
        {
            "label": "China(+86)",
            "value": "86",
            "altName": "CN(+86)"
        },
        {
            "label": "Colombia(+57)",
            "value": "57",
            "altName": "CO(+57)"
        },
        {
            "label": "Costa Rica(+506)",
            "value": "506",
            "altName": "CR(+506)"
        },
        {
            "label": "Cuba(+53)",
            "value": "53",
            "altName": "CU(+53)"
        },
        {
            "label": "Cape Verde(+238)",
            "value": "238",
            "altName": "CV(+238)"
        },
        {
            "label": "Christmas Island(+61)",
            "value": "61",
            "altName": "CX(+61)"
        },
        {
            "label": "Cyprus(+357)",
            "value": "357",
            "altName": "CY(+357)"
        },
        {
            "label": "Czech Republic(+420)",
            "value": "420",
            "altName": "CZ(+420)"
        },
        {
            "label": "Germany(+49)",
            "value": "49",
            "altName": "DE(+49)"
        },
        {
            "label": "Djibouti(+253)",
            "value": "253",
            "altName": "DJ(+253)"
        },
        {
            "label": "Denmark(+45)",
            "value": "45",
            "altName": "DK(+45)"
        },
        {
            "label": "Dominica(+1767)",
            "value": "1767",
            "altName": "DM(+1767)"
        },
        {
            "label": "Dominican Republic(+1809)",
            "value": "1809",
            "altName": "DO(+1809)"
        },
        {
            "label": "Algeria(+213)",
            "value": "213",
            "altName": "DZ(+213)"
        },
        {
            "label": "Ecuador(+593)",
            "value": "593",
            "altName": "EC(+593)"
        },
        {
            "label": "Estonia(+372)",
            "value": "372",
            "altName": "EE(+372)"
        },
        {
            "label": "Egypt(+20)",
            "value": "20",
            "altName": "EG(+20)"
        },
        {
            "label": "Eritrea(+291)",
            "value": "291",
            "altName": "ER(+291)"
        },
        {
            "label": "Spain(+34)",
            "value": "34",
            "altName": "ES(+34)"
        },
        {
            "label": "Ethiopia(+251)",
            "value": "251",
            "altName": "ET(+251)"
        },
        {
            "label": "Finland(+358)",
            "value": "358",
            "altName": "FI(+358)"
        },
        {
            "label": "Fiji(+679)",
            "value": "679",
            "altName": "FJ(+679)"
        },
        {
            "label": "Falkland Islands (Malvinas)(+500)",
            "value": "500",
            "altName": "FK(+500)"
        },
        {
            "label": "Micronesia, Federated States Of(+691)",
            "value": "691",
            "altName": "FM(+691)"
        },
        {
            "label": "Faroe Islands(+298)",
            "value": "298",
            "altName": "FO(+298)"
        },
        {
            "label": "France(+33)",
            "value": "33",
            "altName": "FR(+33)"
        },
        {
            "label": "Gabon(+241)",
            "value": "241",
            "altName": "GA(+241)"
        },
        {
            "label": "United Kingdom(+44)",
            "value": "44",
            "altName": "UK(+44)"
        },
        {
            "label": "Grenada(+1473)",
            "value": "1473",
            "altName": "GD(+1473)"
        },
        {
            "label": "Georgia(+995)",
            "value": "995",
            "altName": "GE(+995)"
        },
        {
            "label": "Ghana(+233)",
            "value": "233",
            "altName": "GH(+233)"
        },
        {
            "label": "Gibraltar(+350)",
            "value": "350",
            "altName": "GI(+350)"
        },
        {
            "label": "Greenland(+299)",
            "value": "299",
            "altName": "GL(+299)"
        },
        {
            "label": "Gambia(+220)",
            "value": "220",
            "altName": "GM(+220)"
        },
        {
            "label": "Guinea(+224)",
            "value": "224",
            "altName": "GN(+224)"
        },
        {
            "label": "Equatorial Guinea(+240)",
            "value": "240",
            "altName": "GQ(+240)"
        },
        {
            "label": "Greece(+30)",
            "value": "30",
            "altName": "GR(+30)"
        },
        {
            "label": "Guatemala(+502)",
            "value": "502",
            "altName": "GT(+502)"
        },
        {
            "label": "Guam(+1671)",
            "value": "1671",
            "altName": "GU(+1671)"
        },
        {
            "label": "Guinea-Bissau(+245)",
            "value": "245",
            "altName": "GW(+245)"
        },
        {
            "label": "Guyana(+592)",
            "value": "592",
            "altName": "GY(+592)"
        },
        {
            "label": "Hong Kong(+852)",
            "value": "852",
            "altName": "HK(+852)"
        },
        {
            "label": "Honduras(+504)",
            "value": "504",
            "altName": "HN(+504)"
        },
        {
            "label": "Croatia(+385)",
            "value": "385",
            "altName": "HR(+385)"
        },
        {
            "label": "Haiti(+509)",
            "value": "509",
            "altName": "HT(+509)"
        },
        {
            "label": "Hungary(+36)",
            "value": "36",
            "altName": "HU(+36)"
        },
        {
            "label": "Indonesia(+62)",
            "value": "62",
            "altName": "ID(+62)"
        },
        {
            "label": "Ireland(+353)",
            "value": "353",
            "altName": "IE(+353)"
        },
        {
            "label": "Israel(+972)",
            "value": "972",
            "altName": "IL(+972)"
        },
        {
            "label": "Isle Of Man(+44)",
            "value": "44",
            "altName": "IM(+44)"
        },
        {
            "label": "India(+91)",
            "value": "91",
            "altName": "IN(+91)"
        },
        {
            "label": "Iraq(+964)",
            "value": "964",
            "altName": "IQ(+964)"
        },
        {
            "label": "Iran, Islamic Republic Of(+98)",
            "value": "98",
            "altName": "IR(+98)"
        },
        {
            "label": "Iceland(+354)",
            "value": "354",
            "altName": "IS(+354)"
        },
        {
            "label": "Italy(+39)",
            "value": "39",
            "altName": "IT(+39)"
        },
        {
            "label": "Jamaica(+1876)",
            "value": "1876",
            "altName": "JM(+1876)"
        },
        {
            "label": "Jordan(+962)",
            "value": "962",
            "altName": "JO(+962)"
        },
        {
            "label": "Japan(+81)",
            "value": "81",
            "altName": "JP(+81)"
        },
        {
            "label": "Kenya(+254)",
            "value": "254",
            "altName": "KE(+254)"
        },
        {
            "label": "Kyrgyzstan(+996)",
            "value": "996",
            "altName": "KG(+996)"
        },
        {
            "label": "Cambodia(+855)",
            "value": "855",
            "altName": "KH(+855)"
        },
        {
            "label": "Kiribati(+686)",
            "value": "686",
            "altName": "KI(+686)"
        },
        {
            "label": "Comoros(+269)",
            "value": "269",
            "altName": "KM(+269)"
        },
        {
            "label": "Saint Kitts And Nevis(+1869)",
            "value": "1869",
            "altName": "KN(+1869)"
        },
        {
            "label": "Korea Democratic Peoples Republic Of(+850)",
            "value": "850",
            "altName": "KP(+850)"
        },
        {
            "label": "Korea Republic Of(+82)",
            "value": "82",
            "altName": "KR(+82)"
        },
        {
            "label": "Kuwait(+965)",
            "value": "965",
            "altName": "KW(+965)"
        },
        {
            "label": "Cayman Islands(+1345)",
            "value": "1345",
            "altName": "KY(+1345)"
        },
        {
            "label": "Kazakstan(+7)",
            "value": "7",
            "altName": "KZ(+7)"
        },
        {
            "label": "Lao Peoples Democratic Republic(+856)",
            "value": "856",
            "altName": "LA(+856)"
        },
        {
            "label": "Lebanon(+961)",
            "value": "961",
            "altName": "LB(+961)"
        },
        {
            "label": "Saint Lucia(+1758)",
            "value": "1758",
            "altName": "LC(+1758)"
        },
        {
            "label": "Liechtenstein(+423)",
            "value": "423",
            "altName": "LI(+423)"
        },
        {
            "label": "Sri Lanka(+94)",
            "value": "94",
            "altName": "LK(+94)"
        },
        {
            "label": "Liberia(+231)",
            "value": "231",
            "altName": "LR(+231)"
        },
        {
            "label": "Lesotho(+266)",
            "value": "266",
            "altName": "LS(+266)"
        },
        {
            "label": "Lithuania(+370)",
            "value": "370",
            "altName": "LT(+370)"
        },
        {
            "label": "Luxembourg(+352)",
            "value": "352",
            "altName": "LU(+352)"
        },
        {
            "label": "Latvia(+371)",
            "value": "371",
            "altName": "LV(+371)"
        },
        {
            "label": "Libyan Arab Jamahiriya(+218)",
            "value": "218",
            "altName": "LY(+218)"
        },
        {
            "label": "Morocco(+212)",
            "value": "212",
            "altName": "MA(+212)"
        },
        {
            "label": "Monaco(+377)",
            "value": "377",
            "altName": "MC(+377)"
        },
        {
            "label": "Moldova, Republic Of(+373)",
            "value": "373",
            "altName": "MD(+373)"
        },
        {
            "label": "Montenegro(+382)",
            "value": "382",
            "altName": "ME(+382)"
        },
        {
            "label": "Saint Martin(+1599)",
            "value": "1599",
            "altName": "MF(+1599)"
        },
        {
            "label": "Madagascar(+261)",
            "value": "261",
            "altName": "MG(+261)"
        },
        {
            "label": "Marshall Islands(+692)",
            "value": "692",
            "altName": "MH(+692)"
        },
        {
            "label": "Macedonia, The Former Yugoslav Republic Of(+389)",
            "value": "389",
            "altName": "MK(+389)"
        },
        {
            "label": "Mali(+223)",
            "value": "223",
            "altName": "ML(+223)"
        },
        {
            "label": "Myanmar(+95)",
            "value": "95",
            "altName": "MM(+95)"
        },
        {
            "label": "Mongolia(+976)",
            "value": "976",
            "altName": "MN(+976)"
        },
        {
            "label": "Macau(+853)",
            "value": "853",
            "altName": "MO(+853)"
        },
        {
            "label": "Northern Mariana Islands(+1670)",
            "value": "1670",
            "altName": "MP(+1670)"
        },
        {
            "label": "Mauritania(+222)",
            "value": "222",
            "altName": "MR(+222)"
        },
        {
            "label": "Montserrat(+1664)",
            "value": "1664",
            "altName": "MS(+1664)"
        },
        {
            "label": "Malta(+356)",
            "value": "356",
            "altName": "MT(+356)"
        },
        {
            "label": "Mauritius(+230)",
            "value": "230",
            "altName": "MU(+230)"
        },
        {
            "label": "Maldives(+960)",
            "value": "960",
            "altName": "MV(+960)"
        },
        {
            "label": "Malawi(+265)",
            "value": "265",
            "altName": "MW(+265)"
        },
        {
            "label": "Mexico(+52)",
            "value": "52",
            "altName": "MX(+52)"
        },
        {
            "label": "Malaysia(+60)",
            "value": "60",
            "altName": "MY(+60)"
        },
        {
            "label": "Mozambique(+258)",
            "value": "258",
            "altName": "MZ(+258)"
        },
        {
            "label": "Namibia(+264)",
            "value": "264",
            "altName": "NA(+264)"
        },
        {
            "label": "New Caledonia(+687)",
            "value": "687",
            "altName": "NC(+687)"
        },
        {
            "label": "Niger(+227)",
            "value": "227",
            "altName": "NE(+227)"
        },
        {
            "label": "Nigeria(+234)",
            "value": "234",
            "altName": "NG(+234)"
        },
        {
            "label": "Nicaragua(+505)",
            "value": "505",
            "altName": "NI(+505)"
        },
        {
            "label": "Netherlands(+31)",
            "value": "31",
            "altName": "NL(+31)"
        },
        {
            "label": "Norway(+47)",
            "value": "47",
            "altName": "NO(+47)"
        },
        {
            "label": "Nepal(+977)",
            "value": "977",
            "altName": "NP(+977)"
        },
        {
            "label": "Nauru(+674)",
            "value": "674",
            "altName": "NR(+674)"
        },
        {
            "label": "Niue(+683)",
            "value": "683",
            "altName": "NU(+683)"
        },
        {
            "label": "New Zealand(+64)",
            "value": "64",
            "altName": "NZ(+64)"
        },
        {
            "label": "Oman(+968)",
            "value": "968",
            "altName": "OM(+968)"
        },
        {
            "label": "Panama(+507)",
            "value": "507",
            "altName": "PA(+507)"
        },
        {
            "label": "Peru(+51)",
            "value": "51",
            "altName": "PE(+51)"
        },
        {
            "label": "French Polynesia(+689)",
            "value": "689",
            "altName": "PF(+689)"
        },
        {
            "label": "Papua New Guinea(+675)",
            "value": "675",
            "altName": "PG(+675)"
        },
        {
            "label": "Philippines(+63)",
            "value": "63",
            "altName": "PH(+63)"
        },
        {
            "label": "Pakistan(+92)",
            "value": "92",
            "altName": "PK(+92)"
        },
        {
            "label": "Poland(+48)",
            "value": "48",
            "altName": "PL(+48)"
        },
        {
            "label": "Saint Pierre And Miquelon(+508)",
            "value": "508",
            "altName": "PM(+508)"
        },
        {
            "label": "Pitcairn(+870)",
            "value": "870",
            "altName": "PN(+870)"
        },
        {
            "label": "Puerto Rico(+1)",
            "value": "1",
            "altName": "PR(+1)"
        },
        {
            "label": "Portugal(+351)",
            "value": "351",
            "altName": "PT(+351)"
        },
        {
            "label": "Palau(+680)",
            "value": "680",
            "altName": "PW(+680)"
        },
        {
            "label": "Paraguay(+595)",
            "value": "595",
            "altName": "PY(+595)"
        },
        {
            "label": "Qatar(+974)",
            "value": "974",
            "altName": "QA(+974)"
        },
        {
            "label": "Romania(+40)",
            "value": "40",
            "altName": "RO(+40)"
        },
        {
            "label": "Serbia(+381)",
            "value": "381",
            "altName": "RS(+381)"
        },
        {
            "label": "Russian Federation(+7)",
            "value": "7",
            "altName": "RU(+7)"
        },
        {
            "label": "Rwanda(+250)",
            "value": "250",
            "altName": "RW(+250)"
        },
        {
            "label": "Saudi Arabia(+966)",
            "value": "966",
            "altName": "SA(+966)"
        },
        {
            "label": "Solomon Islands(+677)",
            "value": "677",
            "altName": "SB(+677)"
        },
        {
            "label": "Seychelles(+248)",
            "value": "248",
            "altName": "SC(+248)"
        },
        {
            "label": "Sudan(+249)",
            "value": "249",
            "altName": "SD(+249)"
        },
        {
            "label": "Sweden(+46)",
            "value": "46",
            "altName": "SE(+46)"
        },
        {
            "label": "Singapore(+65)",
            "value": "65",
            "altName": "SG(+65)"
        },
        {
            "label": "Saint Helena(+290)",
            "value": "290",
            "altName": "SH(+290)"
        },
        {
            "label": "Slovenia(+386)",
            "value": "386",
            "altName": "SI(+386)"
        },
        {
            "label": "Slovakia(+421)",
            "value": "421",
            "altName": "SK(+421)"
        },
        {
            "label": "Sierra Leone(+232)",
            "value": "232",
            "altName": "SL(+232)"
        },
        {
            "label": "San Marino(+378)",
            "value": "378",
            "altName": "SM(+378)"
        },
        {
            "label": "Senegal(+221)",
            "value": "221",
            "altName": "SN(+221)"
        },
        {
            "label": "Somalia(+252)",
            "value": "252",
            "altName": "SO(+252)"
        },
        {
            "label": "Suriname(+597)",
            "value": "597",
            "altName": "SR(+597)"
        },
        {
            "label": "Sao Tome And Principe(+239)",
            "value": "239",
            "altName": "ST(+239)"
        },
        {
            "label": "El Salvador(+503)",
            "value": "503",
            "altName": "SV(+503)"
        },
        {
            "label": "Syrian Arab Republic(+963)",
            "value": "963",
            "altName": "SY(+963)"
        },
        {
            "label": "Swaziland(+268)",
            "value": "268",
            "altName": "SZ(+268)"
        },
        {
            "label": "Turks And Caicos Islands(+1649)",
            "value": "1649",
            "altName": "TC(+1649)"
        },
        {
            "label": "Chad(+235)",
            "value": "235",
            "altName": "TD(+235)"
        },
        {
            "label": "Togo(+228)",
            "value": "228",
            "altName": "TG(+228)"
        },
        {
            "label": "Thailand(+66)",
            "value": "66",
            "altName": "TH(+66)"
        },
        {
            "label": "Tajikistan(+992)",
            "value": "992",
            "altName": "TJ(+992)"
        },
        {
            "label": "Tokelau(+690)",
            "value": "690",
            "altName": "TK(+690)"
        },
        {
            "label": "Timor-Leste(+670)",
            "value": "670",
            "altName": "TL(+670)"
        },
        {
            "label": "Turkmenistan(+993)",
            "value": "993",
            "altName": "TM(+993)"
        },
        {
            "label": "Tunisia(+216)",
            "value": "216",
            "altName": "TN(+216)"
        },
        {
            "label": "Tonga(+676)",
            "value": "676",
            "altName": "TO(+676)"
        },
        {
            "label": "Turkey(+90)",
            "value": "90",
            "altName": "TR(+90)"
        },
        {
            "label": "Trinidad And Tobago(+1868)",
            "value": "1868",
            "altName": "TT(+1868)"
        },
        {
            "label": "Tuvalu(+688)",
            "value": "688",
            "altName": "TV(+688)"
        },
        {
            "label": "Taiwan, Province Of China(+886)",
            "value": "886",
            "altName": "TW(+886)"
        },
        {
            "label": "Tanzania, United Republic Of(+255)",
            "value": "255",
            "altName": "TZ(+255)"
        },
        {
            "label": "Ukraine(+380)",
            "value": "380",
            "altName": "UA(+380)"
        },
        {
            "label": "Uganda(+256)",
            "value": "256",
            "altName": "UG(+256)"
        },
        {
            "label": "United States(+1)",
            "value": "1",
            "altName": "US(+1)"
        },
        {
            "label": "Uruguay(+598)",
            "value": "598",
            "altName": "UY(+598)"
        },
        {
            "label": "Uzbekistan(+998)",
            "value": "998",
            "altName": "UZ(+998)"
        },
        {
            "label": "Holy See (Vatican City State)(+39)",
            "value": "39",
            "altName": "VA(+39)"
        },
        {
            "label": "Saint Vincent And The Grenadines(+1784)",
            "value": "1784",
            "altName": "VC(+1784)"
        },
        {
            "label": "Venezuela(+58)",
            "value": "58",
            "altName": "VE(+58)"
        },
        {
            "label": "Virgin Islands, British(+1284)",
            "value": "1284",
            "altName": "VG(+1284)"
        },
        {
            "label": "Virgin Islands, U.S.(+1340)",
            "value": "1340",
            "altName": "VI(+1340)"
        },
        {
            "label": "Viet Nam(+84)",
            "value": "84",
            "altName": "VN(+84)"
        },
        {
            "label": "Vanuatu(+678)",
            "value": "678",
            "altName": "VU(+678)"
        },
        {
            "label": "Wallis And Futuna(+681)",
            "value": "681",
            "altName": "WF(+681)"
        },
        {
            "label": "Samoa(+685)",
            "value": "685",
            "altName": "WS(+685)"
        },
        {
            "label": "Kosovo(+381)",
            "value": "381",
            "altName": "XK(+381)"
        },
        {
            "label": "Yemen(+967)",
            "value": "967",
            "altName": "YE(+967)"
        },
        {
            "label": "Mayotte(+262)",
            "value": "262",
            "altName": "YT(+262)"
        },
        {
            "label": "South Africa(+27)",
            "value": "27",
            "altName": "ZA(+27)"
        },
        {
            "label": "Zambia(+260)",
            "value": "260",
            "altName": "ZM(+260)"
        },
        {
            "label": "Zimbabwe(+263)",
            "value": "263",
            "altName": "ZW(+263)"
        }
    ]
  }

  formatAmount(value: number): string {
  if (value >= 1_000_000) {
    return new Intl.NumberFormat('en-US', {
      notation: 'compact',
      compactDisplay: 'short',
      maximumFractionDigits: 1
    }).format(value);
  }

  return new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 2
  }).format(value);
}

}