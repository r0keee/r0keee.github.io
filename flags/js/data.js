// 193 UN member states, grouped into learning packs.
// Cyprus is placed in Europe and Russia in Europe (common convention for learners).
export const COUNTRIES = {
  europe: [
    ['al', 'Albania'], ['ad', 'Andorra'], ['at', 'Austria'], ['by', 'Belarus'],
    ['be', 'Belgium'], ['ba', 'Bosnia and Herzegovina'], ['bg', 'Bulgaria'], ['hr', 'Croatia'],
    ['cy', 'Cyprus'], ['cz', 'Czechia'], ['dk', 'Denmark'], ['ee', 'Estonia'],
    ['fi', 'Finland'], ['fr', 'France'], ['de', 'Germany'], ['gr', 'Greece'],
    ['hu', 'Hungary'], ['is', 'Iceland'], ['ie', 'Ireland'], ['it', 'Italy'],
    ['lv', 'Latvia'], ['li', 'Liechtenstein'], ['lt', 'Lithuania'], ['lu', 'Luxembourg'],
    ['mt', 'Malta'], ['md', 'Moldova'], ['mc', 'Monaco'], ['me', 'Montenegro'],
    ['nl', 'Netherlands'], ['mk', 'North Macedonia'], ['no', 'Norway'], ['pl', 'Poland'],
    ['pt', 'Portugal'], ['ro', 'Romania'], ['ru', 'Russia'], ['sm', 'San Marino'],
    ['rs', 'Serbia'], ['sk', 'Slovakia'], ['si', 'Slovenia'], ['es', 'Spain'],
    ['se', 'Sweden'], ['ch', 'Switzerland'], ['ua', 'Ukraine'], ['gb', 'United Kingdom'],
  ],
  asia: [
    ['af', 'Afghanistan'], ['am', 'Armenia'], ['az', 'Azerbaijan'], ['bh', 'Bahrain'],
    ['bd', 'Bangladesh'], ['bt', 'Bhutan'], ['bn', 'Brunei'], ['kh', 'Cambodia'],
    ['cn', 'China'], ['ge', 'Georgia'], ['in', 'India'], ['id', 'Indonesia'],
    ['ir', 'Iran'], ['iq', 'Iraq'], ['il', 'Israel'], ['jp', 'Japan'],
    ['jo', 'Jordan'], ['kz', 'Kazakhstan'], ['kw', 'Kuwait'], ['kg', 'Kyrgyzstan'],
    ['la', 'Laos'], ['lb', 'Lebanon'], ['my', 'Malaysia'], ['mv', 'Maldives'],
    ['mn', 'Mongolia'], ['mm', 'Myanmar'], ['np', 'Nepal'], ['kp', 'North Korea'],
    ['om', 'Oman'], ['pk', 'Pakistan'], ['ph', 'Philippines'], ['qa', 'Qatar'],
    ['sa', 'Saudi Arabia'], ['sg', 'Singapore'], ['kr', 'South Korea'], ['lk', 'Sri Lanka'],
    ['sy', 'Syria'], ['tj', 'Tajikistan'], ['th', 'Thailand'], ['tl', 'Timor-Leste'],
    ['tr', 'Türkiye'], ['tm', 'Turkmenistan'], ['ae', 'United Arab Emirates'], ['uz', 'Uzbekistan'],
    ['vn', 'Vietnam'], ['ye', 'Yemen'],
  ],
  africa: [
    ['dz', 'Algeria'], ['ao', 'Angola'], ['bj', 'Benin'], ['bw', 'Botswana'],
    ['bf', 'Burkina Faso'], ['bi', 'Burundi'], ['cv', 'Cabo Verde'], ['cm', 'Cameroon'],
    ['cf', 'Central African Republic'], ['td', 'Chad'], ['km', 'Comoros'], ['cg', 'Congo'],
    ['cd', 'DR Congo'], ['ci', 'Côte d’Ivoire'], ['dj', 'Djibouti'], ['eg', 'Egypt'],
    ['gq', 'Equatorial Guinea'], ['er', 'Eritrea'], ['sz', 'Eswatini'], ['et', 'Ethiopia'],
    ['ga', 'Gabon'], ['gm', 'Gambia'], ['gh', 'Ghana'], ['gn', 'Guinea'],
    ['gw', 'Guinea-Bissau'], ['ke', 'Kenya'], ['ls', 'Lesotho'], ['lr', 'Liberia'],
    ['ly', 'Libya'], ['mg', 'Madagascar'], ['mw', 'Malawi'], ['ml', 'Mali'],
    ['mr', 'Mauritania'], ['mu', 'Mauritius'], ['ma', 'Morocco'], ['mz', 'Mozambique'],
    ['na', 'Namibia'], ['ne', 'Niger'], ['ng', 'Nigeria'], ['rw', 'Rwanda'],
    ['st', 'São Tomé and Príncipe'], ['sn', 'Senegal'], ['sc', 'Seychelles'], ['sl', 'Sierra Leone'],
    ['so', 'Somalia'], ['za', 'South Africa'], ['ss', 'South Sudan'], ['sd', 'Sudan'],
    ['tz', 'Tanzania'], ['tg', 'Togo'], ['tn', 'Tunisia'], ['ug', 'Uganda'],
    ['zm', 'Zambia'], ['zw', 'Zimbabwe'],
  ],
  northAmerica: [
    ['ag', 'Antigua and Barbuda'], ['bs', 'Bahamas'], ['bb', 'Barbados'], ['bz', 'Belize'],
    ['ca', 'Canada'], ['cr', 'Costa Rica'], ['cu', 'Cuba'], ['dm', 'Dominica'],
    ['do', 'Dominican Republic'], ['sv', 'El Salvador'], ['gd', 'Grenada'], ['gt', 'Guatemala'],
    ['ht', 'Haiti'], ['hn', 'Honduras'], ['jm', 'Jamaica'], ['mx', 'Mexico'],
    ['ni', 'Nicaragua'], ['pa', 'Panama'], ['kn', 'Saint Kitts and Nevis'], ['lc', 'Saint Lucia'],
    ['vc', 'Saint Vincent and the Grenadines'], ['tt', 'Trinidad and Tobago'], ['us', 'United States'],
  ],
  southAmerica: [
    ['ar', 'Argentina'], ['bo', 'Bolivia'], ['br', 'Brazil'], ['cl', 'Chile'],
    ['co', 'Colombia'], ['ec', 'Ecuador'], ['gy', 'Guyana'], ['py', 'Paraguay'],
    ['pe', 'Peru'], ['sr', 'Suriname'], ['uy', 'Uruguay'], ['ve', 'Venezuela'],
  ],
  oceania: [
    ['au', 'Australia'], ['fj', 'Fiji'], ['ki', 'Kiribati'], ['mh', 'Marshall Islands'],
    ['fm', 'Micronesia'], ['nr', 'Nauru'], ['nz', 'New Zealand'], ['pw', 'Palau'],
    ['pg', 'Papua New Guinea'], ['ws', 'Samoa'], ['sb', 'Solomon Islands'], ['to', 'Tonga'],
    ['tv', 'Tuvalu'], ['vu', 'Vanuatu'],
  ],
};

export const PACKS = [
  { id: 'world', name: 'World', subtitle: 'All UN member states', regions: Object.keys(COUNTRIES) },
  { id: 'europe', name: 'Europe', regions: ['europe'] },
  { id: 'asia', name: 'Asia', regions: ['asia'] },
  { id: 'africa', name: 'Africa', regions: ['africa'] },
  { id: 'northAmerica', name: 'North America', subtitle: 'Incl. Central America & Caribbean', regions: ['northAmerica'] },
  { id: 'southAmerica', name: 'South America', regions: ['southAmerica'] },
  { id: 'oceania', name: 'Oceania', regions: ['oceania'] },
];

export const NAMES = Object.fromEntries(Object.values(COUNTRIES).flat());

export function packCodes(pack) {
  return pack.regions.flatMap((r) => COUNTRIES[r].map(([code]) => code));
}
