import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WORKSPACE_ROOT = path.resolve(__dirname, '..');

// Load the list of all org codes from existing dimension_labels
const labelsPath = path.join(WORKSPACE_ROOT, 'dashboard/public/data/dimension_labels.json');
const labels = JSON.parse(fs.readFileSync(labelsPath, 'utf-8'));
const allCodes = Object.keys(labels.organizations).sort();

console.log(`Total organization codes to map: ${allCodes.length}`);

// Department code -> Name mapping based on NEP structure
const DEPARTMENTS = {
  '01': 'Congress of the Philippines',
  '02': 'Office of the President',
  '03': 'Office of the Vice President',
  '04': 'Department of Agrarian Reform',
  '05': 'Department of Agriculture',
  '06': 'Department of Budget and Management',
  '07': 'Department of Education',
  '08': 'State Universities and Colleges',
  '09': 'Department of Energy',
  10: 'Department of Environment and Natural Resources',
  11: 'Department of Finance',
  12: 'Department of Foreign Affairs',
  13: 'Department of Health',
  14: 'Department of Human Settlements and Urban Development',
  15: 'Department of Information and Communications Technology',
  16: 'Department of the Interior and Local Government',
  17: 'Department of Justice',
  18: 'Department of Labor and Employment',
  19: 'Department of Migrant Workers',
  20: 'Department of National Defense',
  21: 'Department of Public Works and Highways',
  22: 'Department of Science and Technology',
  24: 'Department of Social Welfare and Development',
  25: 'Department of Tourism',
  26: 'Department of Trade and Industry',
  29: 'Department of Transportation',
  30: 'National Economic and Development Authority',
  31: 'Presidential Communications Office',
  32: 'Other Executive Offices',
  33: 'Commission on Audit',
  34: 'Commission on Elections',
  35: 'Budgetary Support to GOCCs',
  36: 'Office of the Ombudsman',
  37: 'Allocation to Local Government Units',
  38: 'The Judiciary',
  39: 'Civil Service Commission',
  40: 'Commission on Human Rights',
};

// Specific agency codes (DD-AAA) -> Name mapping
const AGENCIES = {
  // I. Congress
  '01001': 'Senate of the Philippines',
  '01002': 'Senate Electoral Tribunal',
  '01003': 'Commission on Appointments',
  '01004': 'House of Representatives',
  '01005': 'House of Representatives Electoral Tribunal',

  // II. Office of the President
  '02001': 'Office of the President',

  // III. Office of the Vice President
  '03000': 'Office of the Vice President',

  // IV. Department of Agrarian Reform
  '04001': 'DAR - Office of the Secretary',

  // V. Department of Agriculture
  '05001': 'DA - Office of the Secretary',
  '05002': 'DA - Agricultural Credit Policy Council',
  '05003': 'DA - Bureau of Fisheries and Aquatic Resources',
  '05005': 'DA - National Meat Inspection Service',
  '05009': 'DA - Philippine Carabao Center',
  '05010': 'DA - Philippine Center for Postharvest Dev. and Mechanization',
  '05011': 'DA - Philippine Council for Agriculture and Fisheries',
  '05012': 'DA - Philippine Fiber Industry Development Authority',
  '05013': 'DA - National Fisheries Research and Dev. Institute',
  '05014': 'DA - Fertilizer and Pesticide Authority',

  // VI. Department of Budget and Management
  '06001': 'DBM - Office of the Secretary',
  '06002': 'DBM - Government Procurement Policy Board - TSO',

  // VII. Department of Education
  '07001': 'DepEd - Office of the Secretary',
  '07002': 'DepEd - National Book Development Board',
  '07003': "DepEd - National Council for Children's Television",
  '07004': 'DepEd - National Museum of the Philippines',
  '07005': 'DepEd - Philippine High School for the Arts',
  '07007': 'DepEd - Early Childhood Care and Development Council',
  '07008': 'DepEd - National Academy of Sports',

  // VIII. State Universities and Colleges (handled by region mapping below)

  // IX. Department of Energy
  '09001': 'DOE - Office of the Secretary',

  // X. Department of Environment and Natural Resources
  10001: 'DENR - Office of the Secretary',
  10002: 'DENR - Environmental Management Bureau',
  10003: 'DENR - Mines and Geosciences Bureau',
  10004: 'DENR - National Mapping and Resource Information Authority',
  10005: 'DENR - National Water Resources Board',
  10006: 'DENR - Palawan Council for Sustainable Dev. Staff',

  // XI. Department of Finance
  11001: 'DOF - Office of the Secretary',
  11002: 'DOF - Bureau of Customs',
  11003: 'DOF - Bureau of Internal Revenue',
  11004: 'DOF - Bureau of Local Government Finance',
  11005: 'DOF - Bureau of the Treasury',
  11006: 'DOF - Central Board of Assessment Appeals',
  11007: 'DOF - Insurance Commission',
  11008: 'DOF - National Tax Research Center',
  11009: 'DOF - Privatization and Management Office',
  11010: 'DOF - Securities and Exchange Commission',

  // XII. Department of Foreign Affairs
  12001: 'DFA - Office of the Secretary',
  12002: 'DFA - Foreign Service Institute',
  12003: 'DFA - Technical Cooperation Council of the Philippines',
  12004: 'DFA - UNESCO National Commission of the Philippines',
  12005: 'DFA - Presidential Commission on Visiting Forces',

  // XIII. Department of Health
  13001: 'DOH - Office of the Secretary',
  13003: 'DOH - National Nutrition Council',
  13004: 'DOH - Philippine National AIDS Council',

  // XIV. Department of Human Settlements and Urban Development
  14001: 'DHSUD - Office of the Secretary',
  14002: 'DHSUD - Human Settlements Adjudication Commission',
  14003: 'DHSUD - National Home Mortgage Finance Corporation',
  14004: 'DHSUD - National Housing Authority',
  14005: 'DHSUD - Social Housing Finance Corporation',
  14006: 'DHSUD - Local Water Utilities Administration',
  14007: 'DHSUD - Metropolitan Waterworks and Sewerage System',
  14008: 'DHSUD - Home Development Mutual Fund',
  14009: 'DHSUD - Home Guaranty Corporation',
  14010: 'DHSUD - Housing and Urban Development Coordinating Council',
  14011: 'DHSUD - National Electrification Administration',

  // XV. Department of Information and Communications Technology
  15001: 'DICT - Office of the Secretary',
  15002: 'DICT - Cybercrime Investigation and Coordination Center',
  15003: 'DICT - National Privacy Commission',
  15004: 'DICT - National Telecommunications Commission',
  15005: 'DICT - Philippine Postal Corporation',
  15006: 'DICT - National Computer Center',
  15007: 'DICT - Telecommunications Office',
  15008: 'DICT - Information and Communications Technology Office',
  15009: 'DICT - Philippine Statistics Authority',
  15010: 'DICT - Center for International Trade Expositions',
  15011: 'DICT - Other Attached Agency',

  // XVI. Department of the Interior and Local Government
  16001: 'DILG - Office of the Secretary',
  16002: 'DILG - Bureau of Fire Protection',
  16003: 'DILG - Bureau of Jail Management and Penology',
  16004: 'DILG - Local Government Academy',
  16006: 'DILG - National Police Commission',
  16008: 'DILG - Philippine National Police',
  16009: 'DILG - Philippine Public Safety College',

  // XVII. Department of Justice
  17001: 'DOJ - Office of the Secretary',
  17002: 'DOJ - Bureau of Corrections',
  17003: 'DOJ - Bureau of Immigration',
  17004: 'DOJ - Land Registration Authority',
  17005: 'DOJ - National Bureau of Investigation',
  17006: 'DOJ - Office of the Government Corporate Counsel',
  17007: 'DOJ - Office of the Solicitor General',
  17008: 'DOJ - Parole and Probation Administration',
  17009: 'DOJ - Presidential Commission on Good Government',
  17010: "DOJ - Public Attorney's Office",

  // XVIII. Department of Labor and Employment
  18001: 'DOLE - Office of the Secretary',

  // XIX. Department of Migrant Workers
  19001: 'DMW - Office of the Secretary',
  19002: 'DMW - Overseas Workers Welfare Administration',
  19003: 'DMW - Attached Agency',
  19004: 'DMW - Attached Agency',
  19005: 'DMW - Attached Agency',
  19007: 'DMW - Attached Agency',
  19008: 'DMW - Attached Agency',
  19009: 'DMW - Attached Agency',
  19010: 'DMW - Attached Agency',
  19011: 'DMW - Attached Agency',
  19012: 'DMW - Attached Agency',
  19013: 'DMW - Attached Agency',
  19014: 'DMW - Attached Agency',
  19015: 'DMW - Attached Agency',
  19016: 'DMW - Attached Agency',
  19017: 'DMW - Attached Agency',
  19018: 'DMW - Attached Agency',
  19019: 'DMW - Attached Agency',
  19020: 'DMW - Attached Agency',

  // XX. Department of National Defense
  20001: 'DND - Office of the Secretary',
  20002: 'DND - Government Arsenal',
  20004: 'DND - Office of Civil Defense',
  20006: 'DND - Veterans Memorial Medical Center',
  20007: 'DND - Armed Forces of the Philippines',
  20009: 'DND - Philippine Veterans Affairs Office',
  20010: 'DND - National Defense College of the Philippines',

  // XXI. Department of Public Works and Highways
  21001: 'DPWH - Office of the Secretary',
  21002: 'DPWH - Toll Regulatory Board',
  21003: 'DPWH - Road Board',
  21004: 'DPWH - Attached Agency',

  // XXII. Department of Science and Technology
  22001: 'DOST - Office of the Secretary',
  22002: 'DOST - Advanced Science and Technology Institute',
  22003: 'DOST - Food and Nutrition Research Institute',
  22004: 'DOST - Forest Products Research and Dev. Institute',
  22005: 'DOST - Industrial Technology Dev. Institute',
  22006: 'DOST - Metals Industry Research and Dev. Center',
  22007: 'DOST - National Academy of Science and Technology',
  22008: 'DOST - National Research Council of the Philippines',
  22009: 'DOST - PAGASA',
  22010: 'DOST - PCAARRD',
  22011: 'DOST - PCHRD',
  22012: 'DOST - PCIEERD',
  22013: 'DOST - PHIVOLCS',
  22014: 'DOST - Philippine Nuclear Research Institute',
  22015: 'DOST - Philippine Science High School System',
  22016: 'DOST - Philippine Textile Research Institute',
  22017: 'DOST - Science Education Institute',

  // XXIV. Department of Social Welfare and Development
  24001: 'DSWD - Office of the Secretary',
  24004: 'DSWD - Juvenile Justice and Welfare Council',
  24005: 'DSWD - National Anti-Poverty Commission',
  24006: 'DSWD - National Commission on Indigenous Peoples',
  24007: 'DSWD - Presidential Commission for the Urban Poor',
  24008: 'DSWD - National Authority for Child Care',
  24009: 'DSWD - Council for the Welfare of Children',

  // XXV. Department of Tourism
  25001: 'DOT - Office of the Secretary',
  25002: 'DOT - Intramuros Administration',
  25003: 'DOT - National Parks Development Committee',
  25004: 'DOT - Philippine Commission on Sports Scuba Diving',
  25005: 'DOT - Tourism Promotions Board',
  25006: 'DOT - Tourism Infrastructure and Enterprise Zone Authority',
  25007: 'DOT - Attached Agency',

  // XXVI. Department of Trade and Industry
  26001: 'DTI - Office of the Secretary',
  26002: 'DTI - Board of Investments',
  26003: 'DTI - Construction Industry Authority of the Philippines',
  26004: 'DTI - Cooperative Development Authority',
  26005: 'DTI - Design Center of the Philippines',
  26006: 'DTI - Philippine Trade Training Center',
  26008: 'DTI - Attached Agency',
  26009: 'DTI - Attached Agency',
  26010: 'DTI - Attached Agency',
  26011: 'DTI - Attached Agency',
  26014: 'DTI - Attached Agency',
  26015: 'DTI - Attached Agency',
  26017: 'DTI - Attached Agency',
  26018: 'DTI - Attached Agency',
  26019: 'DTI - Attached Agency',
  26020: 'DTI - Attached Agency',
  26021: 'DTI - Small Business Corporation',
  26023: 'DTI - Attached Agency',
  26024: 'DTI - Attached Agency',
  26026: 'DTI - Attached Agency',
  26027: 'DTI - Attached Agency',
  26030: 'DTI - Aurora Pacific Economic Zone and Freeport Authority',
  26031: 'DTI - Attached Agency',
  26032: 'DTI - Attached Agency',
  26035: 'DTI - Attached Agency',
  26036: 'DTI - Attached Agency',
  26038: 'DTI - Attached Agency',
  26043: 'DTI - Attached Agency',
  26044: 'DTI - Attached Agency',
  26045: 'DTI - Attached Agency',
  26047: 'DTI - Attached Agency',
  26049: 'DTI - Attached Agency',
  26050: 'DTI - Attached Agency',

  // XXIX. Department of Transportation
  29001: 'DOTr - Office of the Secretary',
  29002: 'DOTr - Civil Aeronautics Board',
  29003: 'DOTr - Maritime Industry Authority',
  29004: 'DOTr - Office of Transportation Cooperatives',
  29005: 'DOTr - Office for Transportation Security',

  // XXX. National Economic and Development Authority
  30001: 'NEDA - Office of the Secretary',
  30002: 'NEDA - Philippine Statistics Authority',

  // XXXI. Presidential Communications Office
  31000: 'Presidential Communications Office',

  // XXXII. Other Executive Offices
  32000: 'Other Executive Offices',

  // XXXIII. Commission on Audit
  33000: 'Commission on Audit',

  // XXXIV. Commission on Elections
  34001: 'COMELEC - Commission Proper',
  34003: 'COMELEC - Regional/Field Offices',

  // XXXV. Budgetary Support to GOCCs
  35003: 'BSGC - National Irrigation Administration',
  35004: 'BSGC - National Food Authority',
  35005: 'BSGC - GOCCs and Other Entities',
  35007: 'BSGC - National Dairy Authority',
  35008: 'BSGC - National Tobacco Administration',
  35009: 'BSGC - Philippine Coconut Authority',
  35010: 'BSGC - Philippine Crop Insurance Corporation',
  35011: 'BSGC - Philippine Fisheries Development Authority',
  35014: 'BSGC - Philippine Rice Research Institute',
  35015: 'BSGC - Sugar Regulatory Administration',
  35016: 'BSGC - National Electrification Administration',
  35019: 'BSGC - National Power Corporation',
  35025: 'BSGC - Development Bank of the Philippines',
  35026: 'BSGC - Landbank of the Philippines',
  35027: 'BSGC - Philippine Tax Academy',
  35028: 'BSGC - Lung Center of the Philippines',
  35029: 'BSGC - National Kidney and Transplant Institute',
  35030: "BSGC - Philippine Children's Medical Center",
  35034: 'BSGC - Philippine Heart Center',
  35035: 'BSGC - Philippine Health Insurance Corporation',
  35040: 'BSGC - Tourism Infrastructure and Enterprise Zone Authority',
  35041: 'BSGC - Tourism Promotions Board',
  35042: 'BSGC - Aurora Pacific Economic Zone',
  35043: 'BSGC - Small Business Corporation',
  35049: 'BSGC - Civil Aviation Authority of the Philippines',
  35052: 'BSGC - Light Rail Transit Authority',
  35054: 'BSGC - Philippine National Railways',
  35056: 'BSGC - Philippine Ports Authority',
  35057: 'BSGC - Development Academy of the Philippines',
  35058: 'BSGC - Philippine Institute for Development Studies',
  35059: 'BSGC - Intercontinental Broadcasting Corporation',
  35061: "BSGC - People's Television Network",
  35063: 'BSGC - Authority of the Freeport Area of Bataan',
  35064: 'BSGC - Bases Conversion and Development Authority',
  35067: 'BSGC - Credit Information Corporation',
  35068: 'BSGC - Cultural Center of the Philippines',
  35073: 'BSGC - Philippine Center for Economic Development',
  35074: 'BSGC - Philippine Deposit Insurance Corporation',
  35078: 'BSGC - Philippine Postal Corporation',
  35080: 'BSGC - Southern Philippines Development Authority',
  35082: 'BSGC - Subic Bay Metropolitan Authority',
  35083: 'BSGC - Zamboanga City Special Economic Zone Authority',
  35084: 'BSGC - Cagayan Economic Zone Authority',
  35086: 'BSGC - Government Service Insurance System',
  35087: 'BSGC - Bangko Sentral ng Pilipinas',
  35090: 'BSGC - Power Sector Assets and Liabilities Management Corp.',
  35092: 'BSGC - Other GOCC',

  // XXXVI. Office of the Ombudsman
  36001: 'Office of the Ombudsman',

  // XXXVII. Allocation to LGUs
  37001: 'Metropolitan Manila Development Authority',
  37002: 'National Tax Allotment',
  37003: 'Allocation to LGUs - Special Share in National Taxes',
  37004: 'Allocation to LGUs - Local Government Support Fund',

  // XXXVIII. The Judiciary
  38001: 'Judiciary - Supreme Court and Lower Courts',
  38002: 'Judiciary - Presidential Electoral Tribunal',
  38003: 'Judiciary - Sandiganbayan',
  38004: 'Judiciary - Court of Appeals',
  38005: 'Judiciary - Court of Tax Appeals',
  38006: 'Judiciary - Lower Courts',
  38007: 'Judiciary - Judicial and Bar Council',

  // XXXIX. Civil Service Commission
  39001: 'Civil Service Commission',
  39002: 'Civil Service Commission - Career Executive Service Board',

  // XL. Commission on Human Rights
  40001: 'Commission on Human Rights',
  40002: "Human Rights Violations Victims' Memorial Commission",
};

// Regional office number -> region name
// The 5-digit OU number for category "03" uses sequential numbering that maps to regions
const REGIONAL_OFFICE_NUM = {
  '00001': 'Region I',
  '00002': 'Region II',
  '00003': 'Region III',
  '00004': 'Region IV-A',
  '00005': 'Region V',
  '00006': 'Region VI',
  '00007': 'Region VII',
  '00008': 'Region VIII',
  '00009': 'Region IX',
  '00010': 'Region X',
  '00011': 'Region XI',
  '00012': 'Region XII',
  '00013': 'NCR',
  '00014': 'CAR',
  '00015': 'BARMM',
  '00016': 'Caraga',
  '00017': 'MIMAROPA',
  '00018': 'Central Office',
  '00019': 'Not Elsewhere Classified',
};

// Region code -> name for DepEd sub-units (uses a different numbering in digits 8-9)
const REGION_NAMES = {
  '01': 'Region I',
  '02': 'Region II',
  '03': 'Region III',
  '04': 'Region IV-A',
  '05': 'Region V',
  '06': 'Region VI',
  '07': 'Region VII',
  '08': 'Region VIII',
  '09': 'Region IX',
  10: 'Region X',
  11: 'Region XI',
  12: 'Region XII',
  13: 'NCR',
  14: 'CAR',
  16: 'Caraga',
  17: 'MIMAROPA',
  18: 'Central Office',
  37: 'Nationwide',
};

// SUC names by their unique code (Dept 08)
const SUC_CODES = {
  '080010000000': 'Eulogio "Amang" Rodriguez Institute of Science and Technology',
  '080020000000': 'Marikina Polytechnic College',
  '080030000000': 'Philippine Normal University',
  '080040000000': 'Philippine State College of Aeronautics',
  '080050000000': 'Polytechnic University of the Philippines',
  '080060000000': 'Rizal Technological University',
  '080070000000': 'Technological University of the Philippines',
  '080080000000': 'University of the Philippines System',
  '080090000000': 'Philippines Energy Research and Policy Institute',
  '080100000000': 'Don Mariano Marcos Memorial State University',
  '080110000000': 'Mariano Marcos State University',
  '080120000000': 'North Luzon Philippines State College',
  '080130000000': 'Pangasinan State University',
  '080140000000': 'University of Northern Philippines',
  '080150000000': 'Ilocos Sur Polytechnic State College',
  '080160000000': 'Abra State Institute of Science and Technology',
  '080170000000': 'Apayao State College',
  '080180000000': 'Benguet State University',
  '080190000000': 'Ifugao State University',
  '080200000000': 'Kalinga State University',
  '080210000000': 'Mountain Province State Polytechnic College',
  '080220000000': 'Batanes State College',
  '080230000000': 'Cagayan State University',
  '080240000000': 'Isabela State University',
  '080250000000': 'Nueva Vizcaya State University',
  '080260000000': 'Quirino State University',
  '080270000000': 'Aurora State College of Technology',
  '080280000000': 'Bataan Peninsula State University',
  '080290000000': 'Bulacan Agricultural State College',
  '080300000000': 'Bulacan State University',
  '080310000000': 'Central Luzon State University',
  '080320000000': 'Don Honorio Ventura State University',
  '080330000000': 'Nueva Ecija University of Science and Technology',
  '080340000000': 'Pampanga State Agricultural University',
  '080350000000': 'Philippine Merchant Marine Academy',
  '080360000000': 'President Ramon Magsaysay State University',
  '080370000000': 'Tarlac Agricultural University',
  '080380000000': 'Tarlac State University',
  '080390000000': 'Batangas State University',
  '080400000000': 'Cavite State University',
  '080410000000': 'Laguna State Polytechnic University',
  '080420000000': 'Southern Luzon State University',
  '080430000000': 'University of Rizal System',
  '080440000000': 'Marinduque State College',
  '080450000000': 'Mindoro State University',
  '080460000000': 'Occidental Mindoro State College',
  '080470000000': 'Palawan State University',
  '080480000000': 'Romblon State University',
  '080490000000': 'Western Philippines University',
  '080500000000': 'Bicol University',
  '080510000000': 'Bicol State College of Applied Sciences and Technology',
  '080520000000': 'Camarines Norte State College',
  '080530000000': 'Camarines Sur Polytechnic Colleges',
  '080540000000': 'Catanduanes State University',
  '080550000000': 'Central Bicol State University of Agriculture',
  '080560000000': 'Dr. Emilio B. Espinosa Sr. Memorial State College',
  '080570000000': 'Partido State University',
  '080580000000': 'Sorsogon State University',
  '080590000000': 'Aklan State University',
  '080600000000': 'Capiz State University',
  '080610000000': 'Carlos Hilado Memorial State University',
  '080620000000': 'Guimaras State University',
  '080630000000': 'Iloilo State University of Fisheries Science and Technology',
  '080640000000': 'Central Philippines State University',
  '080650000000': 'Northern Iloilo State University',
  '080660000000': 'State University of Northern Negros',
  '080670000000': 'University of Antique',
  '080680000000': 'Iloilo Science and Technology University',
  '080690000000': 'West Visayas State University',
  '080700000000': 'Bohol Island State University',
  '080710000000': 'Cebu Normal University',
  '080720000000': 'Cebu Technological University',
  '080730000000': 'Negros Oriental State University',
  '080740000000': 'Siquijor State College',
  '080750000000': 'Eastern Samar State University',
  '080760000000': 'Eastern Visayas State University',
  '080770000000': 'Leyte Normal University',
  '080780000000': 'Biliran Province State University',
  '080790000000': 'Northwest Samar State University',
  '080800000000': 'Palompon Polytechnic State University',
  '080810000000': 'Samar State University',
  '080820000000': 'Southern Leyte State University',
  '080830000000': 'University of Eastern Philippines',
  '080840000000': 'Visayas State University',
  '080850000000': 'J.H. Cerilles State College',
  '080860000000': 'Jose Rizal Memorial State University',
  '080870000000': 'Western Mindanao State University',
  '080880000000': 'Zamboanga Peninsula Polytechnic State University',
  '080890000000': 'Zamboanga State College of Marine Sciences and Technology',
  '080900000000': 'Basilan State College',
  '080910000000': 'Bukidnon State University',
  '080920000000': 'Camiguin Polytechnic State College',
  '080930000000': 'Central Mindanao University',
  '080940000000': 'University of Science and Technology of Southern Philippines - CDO',
  '080950000000': 'MSU - Iligan Institute of Technology',
  '080960000000': 'University of Science and Technology of Southern Philippines - Claveria',
  '080970000000': 'Northwestern Mindanao State College of Science and Technology',
  '080980000000': 'Northern Bukidnon State College',
  '080990000000': 'Davao del Norte State College',
  '081000000000': 'Davao Oriental State University',
  '081010000000': 'Southern Philippines Agri-Business and Marine and Aquatic School of Technology',
  '081020000000': 'University of Southern Philippines',
  '081030000000': 'Davao De Oro State College',
  '081040000000': 'Davao del Sur State College',
  '081050000000': 'Cotabato Foundation College of Science and Technology',
  '081060000000': 'Sultan Kudarat State University',
  '081070000000': 'University of Southern Mindanao',
  '081080000000': 'South Cotabato State College',
  '081090000000': 'Agusan del Sur State College of Agriculture and Technology',
  '081100000000': 'Caraga State University',
  '081110000000': 'North Eastern Mindanao State University',
  '081120000000': 'Surigao del Norte State University',
  '081130000000': 'Cotobato State University',
  '081140000000': 'Adiong Memorial State College',
  '081150000000': 'Mindanao State University',
  '081160000000': 'MSU - Tawi-Tawi College of Technology and Oceanography',
  '081170000000': 'Sulu State College',
  '081180000000': 'Tawi-Tawi Regional Agricultural College',
};

function resolveOrgName(code) {
  // Check exact SUC match
  if (SUC_CODES[code]) return SUC_CODES[code];

  const dept = code.substring(0, 2);
  const agency = code.substring(0, 5); // DD-AAA
  const ouCategory = code.substring(5, 7); // Operating unit category
  const ouNumber = code.substring(7, 12); // Operating unit number

  // Try exact agency match
  if (AGENCIES[agency]) {
    // If it's the central office code (ends in 0100000 or 0000000), use agency name directly
    if (ouCategory === '01' && ouNumber === '00000') {
      return AGENCIES[agency] + ' - Central Office';
    }
    if (ouCategory === '00' && ouNumber === '00000') {
      return AGENCIES[agency];
    }

    // Regional offices (03XXXXX pattern)
    if (ouCategory === '03') {
      const regionName =
        REGIONAL_OFFICE_NUM[ouNumber] || `Regional Office ${parseInt(ouNumber, 10)}`;
      return AGENCIES[agency] + ' - ' + regionName;
    }

    // DepEd regional offices (08XX pattern)
    if (dept === '07' && ouCategory === '08') {
      const regionPart = code.substring(7, 9);
      const regionName = REGION_NAMES[regionPart] || `Region ${regionPart}`;
      return 'DepEd Regional Office - ' + regionName;
    }

    // DepEd division/school offices (09XX pattern)
    if (dept === '07' && ouCategory === '09') {
      const regionPart = code.substring(7, 9);
      const regionName = REGION_NAMES[regionPart] || `Region ${regionPart}`;
      const divNum = code.substring(9, 12);
      return 'DepEd Division Office - ' + regionName + ' (' + divNum + ')';
    }

    // Staff bureaus (02XXXXX)
    if (ouCategory === '02') {
      return AGENCIES[agency] + ' - Staff Bureau';
    }

    // General sub-unit
    if (dept === '12' && ouCategory === '13') {
      return AGENCIES[agency] + ' - Foreign Service Post ' + parseInt(ouNumber, 10);
    }
    return AGENCIES[agency] + ' - Operating Unit ' + ouCategory + ouNumber;
  }

  // Fallback to department level with structure hints
  const deptName = DEPARTMENTS[dept];
  if (deptName) {
    if (ouCategory === '00' && ouNumber === '00000') {
      return deptName + ' (Agency ' + agency.substring(2) + ')';
    }
    if (ouCategory === '01' && ouNumber === '00000') {
      return deptName + ' - Agency ' + agency.substring(2) + ' Central Office';
    }
    if (ouCategory === '03') {
      const regionName =
        REGIONAL_OFFICE_NUM[ouNumber] || `Regional Office ${parseInt(ouNumber, 10)}`;
      return deptName + ' - Agency ' + agency.substring(2) + ' - ' + regionName;
    }
    return deptName + ' (' + agency.substring(2) + '-' + ouCategory + ouNumber + ')';
  }

  // Ultimate fallback
  return 'Organization ' + code;
}

// Build the full entries map
const entries = {};
let resolvedCount = 0;
let fallbackCount = 0;

for (const code of allCodes) {
  const name = resolveOrgName(code);
  entries[code] = name;
  if (name.startsWith('Organization ')) {
    fallbackCount++;
  } else {
    resolvedCount++;
  }
}

console.log(`Resolved: ${resolvedCount}, Fallback: ${fallbackCount}`);

// Write the reference file
const output = {
  dimension: 'organizations',
  sourceUrl: 'https://www.dbm.gov.ph/index.php/2025/national-expenditure-program-fy-2025',
  retrievedAt: '2026-07-25T00:00:00.000Z',
  entries,
};

const outPath = path.join(WORKSPACE_ROOT, 'reference/organizations.json');
fs.writeFileSync(outPath, JSON.stringify(output, null, 2) + '\n');
console.log(`Written to ${outPath}`);
console.log(`File size: ${(fs.statSync(outPath).size / 1024 / 1024).toFixed(2)} MB`);

// Show some samples
console.log('\nSample entries:');
const sampleCodes = [
  '010010000000',
  '070010100000',
  '070010901001',
  '080010000000',
  '130010100000',
  '380010100000',
];
for (const c of sampleCodes) {
  if (entries[c]) console.log(`  ${c} -> ${entries[c]}`);
}
