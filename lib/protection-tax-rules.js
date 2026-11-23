/* VINORYX product tax guidance. Official sources checked 2026-11-19.
 * Taxability only: no rate, local jurisdiction, motor-vehicle excise/privilege tax,
 * insurance-premium tax, or buyer exemption is inferred by this data set.
 * Rules concern optional, separately priced consumer protection sold by a dealer.
 * A null result is unknown/conditional, never an exemption. Lease rules are not
 * inherited from finance/cash rules; the engine must enforce appliesTo.
 */
(function vinoryxProtectionTaxRules() {
  'use strict';
  const checkedAt = '2026-11-19';
  const categories = ['vsc', 'appearance', 'dent', 'tire', 'key', 'gap', 'maintenance'];
  const names = {
    AL:'Alabama', AK:'Alaska', AZ:'Arizona', AR:'Arkansas', CA:'California',
    CO:'Colorado', CT:'Connecticut', DE:'Delaware', DC:'District of Columbia',
    FL:'Florida', GA:'Georgia', HI:'Hawaii', ID:'Idaho', IL:'Illinois', IN:'Indiana',
    IA:'Iowa', KS:'Kansas', KY:'Kentucky', LA:'Louisiana', ME:'Maine', MD:'Maryland',
    MA:'Massachusetts', MI:'Michigan', MN:'Minnesota', MS:'Mississippi', MO:'Missouri',
    MT:'Montana', NE:'Nebraska', NV:'Nevada', NH:'New Hampshire', NJ:'New Jersey',
    NM:'New Mexico', NY:'New York', NC:'North Carolina', ND:'North Dakota',
    OH:'Ohio', OK:'Oklahoma', OR:'Oregon', PA:'Pennsylvania', RI:'Rhode Island',
    SC:'South Carolina', SD:'South Dakota', TN:'Tennessee', TX:'Texas', UT:'Utah',
    VT:'Vermont', VA:'Virginia', WA:'Washington', WV:'West Virginia', WI:'Wisconsin', WY:'Wyoming'
  };
  const states = Object.fromEntries(Object.entries(names).map(([code,name]) => [code, {
    name, sources: [], rules: Object.fromEntries(categories.map(category => [category, {
      taxable: null, status: 'unverified', appliesTo: ['FINANCE','CASH'], sourceIds: [],
      note: 'No verified automatic rule for this product. Keep the dealer-approved tax setting.'
    }]))
  }]));
  function source(state, url, title) {
    return states[state].sources.push({url, title, checkedAt}) - 1;
  }
  function rule(state, list, taxable, note, sourceIds, extra = {}) {
    for (const category of list) states[state].rules[category] = {
      taxable, status: taxable === null ? 'conditional' : 'verified',
      appliesTo: ['FINANCE','CASH'], note, sourceIds: [...sourceIds], checkedAt, ...extra
    };
  }
  const repairContracts = ['vsc','dent','tire','key','maintenance'];
  const allProtection = ['vsc','appearance','dent','tire','key','maintenance'];

  const al = source('AL','https://www.revenue.alabama.gov/wp-content/uploads/2021/12/810-6-1-.186.05.pdf','Alabama rule 810-6-1-.186.05: extended warranties and service contracts');
  rule('AL',repairContracts,false,'Separately sold extended warranty/service contract: no sales tax on the contract sale.',[al]);
  rule('AL',['appearance'],null,'A physical coating and an optional service contract are different products; verify the appearance package.',[al]);

  const az = source('AZ','https://www.azleg.gov/ars/42/05061.htm','Arizona Revised Statutes 42-5061(A)(3): warranty and service contracts');
  const azCity = source('AZ','https://azdor.gov/model-city-tax-code/articles-and-sections/retail-sales-exemptions','Arizona Model City Tax Code 465: separately charged contract exemption');
  rule('AZ',repairContracts,false,'Separately charged warranty/maintenance/service contracts are excluded from retail transaction privilege tax; keep separate sales records.',[az,azCity],{conditions:['optional','separatelyStated']});

  const ar = source('AR','https://codeofarrules.arkansas.gov/Rules/Rule?chapterID=33&levelType=section&partID=971&sectionID=62966&subChapterID=241&subPartID=9363&titleID=26','Arkansas rules: contracts for future taxable services');
  const arVehicle = source('AR','https://codeofarrules.arkansas.gov/Rules/Rule?chapterID=33&levelType=section&partID=971&sectionID=62989&subChapterID=241&subPartID=9365&titleID=26','Arkansas 26 CAR 30-701: motor vehicle warranties and service contracts');
  rule('AR',repairContracts,true,'Contracts for future taxable vehicle services are taxable. With-vehicle and later sales have different collection and sourcing rules.',[ar,arVehicle]);

  const ca = source('CA','https://cdtfa.ca.gov/formspubs/pub119/','California Publication 119: Warranties and Maintenance Agreements');
  rule('CA',repairContracts,false,'Optional, separately charged warranty or maintenance agreement is not taxable; mandatory/bundled coverage differs.',[ca],{conditions:['optional','separatelyStated']});
  rule('CA',['appearance'],null,'Applied coating and a warranty-only plan can have different treatment. Verify the actual appearance package.',[ca]);

  const co = source('CO','https://tax.colorado.gov/sales-use-tax-topics-motor-vehicle-sales','Colorado Revenue: Motor Vehicle Sales');
  rule('CO',repairContracts,null,'Optional separately stated contracts are excluded under state rules; verify home-rule municipal tax treatment before an automatic total-tax setting.',[co]);

  const ct = source('CT','https://portal.ct.gov/DRS/Sales-Tax/Services-Subject-to-Sales-and-Use-Taxes','Connecticut DRS: Services Subject to Sales and Use Taxes');
  const ctDealer = source('CT','https://portal.ct.gov/dmv/-/media/dmv/20/29/dealer-online-manual.ashx?hash=68A4FBB3AEC2B8186194AD1FCB162C4F&rev=ba61361b3abd47e380c4767cc969517c','Connecticut DMV Dealer Online Manual: Sales Tax Q and A');
  rule('CT',allProtection,true,'Vehicle warranty/service contracts and applied fabric guard or paint sealant are taxable.',[ct,ctDealer]);
  rule('CT',['gap'],false,'Optional GAP insurance is not taxable; mandatory coverage is taxable.',[ctDealer],{appliesTo:['FINANCE'],conditions:['optional']});

  const fl = source('FL','https://floridarevenue.com/Forms_library/gt800010.pdf','Florida Sales and Use Tax on Repair of Tangible Personal Property');
  const flDealer = source('FL','https://qas.floridarevenue.com/Forms_library/current/gt400400.pdf','Florida Tax Information for Motor Vehicle Dealers: service warranties and GAP');
  rule('FL',allProtection,true,'Service warranties/maintenance covering property and physical appearance products are taxable; use the applicable product surtax.',[fl,flDealer]);
  rule('FL',['gap'],false,'Optional GAP insurance separately stated on the invoice is excluded from the sales price.',[flDealer],{appliesTo:['FINANCE'],conditions:['optional','separatelyStated']});

  const ga = source('GA','https://rules.sos.ga.gov/gac/560-12-2','Georgia rule 560-12-2-.09: motor vehicle dealers, extended warranties and maintenance agreements');
  rule('GA',repairContracts,false,'Itemized optional extended warranty/maintenance contract is not subject to sales tax at sale.',[ga],{conditions:['optional','separatelyStated']});
  rule('GA',['appearance'],null,'Applied appearance product can affect the vehicle tax base; contract-only coverage differs. Verify dealer treatment.',[ga]);

  const id = source('ID','https://tax.idaho.gov/taxes/sales-use/transportation/motor-vehicles/dealers/sales-price/','Idaho State Tax Commission: Motor Vehicle Dealer Sales Price');
  const idGap = source('ID','https://tax.idaho.gov/wp-content/uploads/pubs/EIS00397/EIS00397_06-04-2019.pdf','Idaho Vehicles and Vessels: Taxable Sales Price');
  rule('ID',repairContracts,false,'Optional service/warranty agreements separately stated on the invoice are excluded from taxable sales price.',[id],{conditions:['optional','separatelyStated']});
  rule('ID',['gap'],false,'Separately stated GAP insurance is excluded from vehicle taxable sales price.',[idGap],{appliesTo:['FINANCE'],conditions:['separatelyStated']});

  const il = source('IL','https://my.ilga.gov/agencies/JCAR/EntirePart?titlepart=08600140','Illinois Administrative Code, 86 Ill. Adm. Code 140.301: Maintenance Agreements');
  rule('IL',repairContracts,false,'Separate maintenance/extended warranty agreement is not taxed at sale; the service provider owes tax on parts supplied.',[il],{conditions:['optional','separatelyStated']});

  const ind = source('IN','https://www.in.gov/dor/files/reference/sib02.pdf','Indiana Sales Tax Information Bulletin 2: optional warranties and maintenance');
  rule('IN',['vsc','dent','tire','key'],false,'Optional warranties against uncertain future repair costs are exempt; plans including routine consumable replacement differ.',[ind]);
  rule('IN',['maintenance'],null,'Maintenance is taxable when the taxable goods exceed the 10% de minimis threshold. Verify the plan allocation.',[ind]);

  const ia = source('IA','https://revenue.iowa.gov/taxes/tax-guidance/sales-use-excise-tax/iowa-sales-and-use-tax-taxable-services','Iowa Revenue: Taxable Services, optional warranty contracts');
  rule('IA',['vsc','dent','tire','key'],true,'Optional warranty contracts are taxable services; use the applicable product rate.',[ia]);

  const ks = source('KS','https://www.ksrevenue.gov/factsheets/fsNewUsedDealers.pdf','Kansas motor vehicle dealership taxability fact sheet');
  const ksPublication = source('KS','https://www.ksrevenue.gov/pub1526.html','Kansas Publication KS-1526: Motor Vehicle Transactions');
  rule('KS',allProtection,true,'Dealer add-ons and warranty, service, or maintenance contracts are taxable. Nonresident/export exemptions need separate review.',[ks,ksPublication]);
  rule('KS',['gap'],false,'Separately stated GAP insurance is exempt on a vehicle purchase; lease charges follow different rules.',[ks],{appliesTo:['FINANCE'],conditions:['separatelyStated']});
  states.KS.jurisdictionNote = 'Resident motor-vehicle sales generally use the dealer location rate. Nonresident transactions differ.';

  const ma = source('MA','https://www.mass.gov/regulations/830-CMR-64h11-service-enterprises','Massachusetts 830 CMR 64H.1.1(5)(g): service contracts');
  const maVehicle = source('MA','https://www.mass.gov/doc/evr-traditional-training-reference-guide/download','Massachusetts RMV EVR Reference Guide: taxable vehicle add-ons');
  const maLease = source('MA','https://www.mass.gov/directive/directive-04-3-motor-vehicle-leases','Massachusetts Directive 04-3: Motor Vehicle Leases');
  rule('MA',repairContracts,false,'Separately priced service/maintenance contract is not taxable at sale.',[ma],{conditions:['optional','separatelyStated']});
  rule('MA',['appearance'],true,'Applied sealcoat/physical protection sold with the vehicle is taxable; a warranty-only plan requires separate treatment.',[maVehicle],{productScope:'appliedAppearanceProduct'});
  rule('MA',['gap'],false,'Separately itemized GAP insurance is not part of the taxable vehicle purchase price.',[maVehicle],{appliesTo:['FINANCE'],conditions:['separatelyStated']});
  states.MA.leaseNote = 'Optional service contracts can be exempt only when separately stated in the lease; no automatic lease rule is applied.';

  const md = source('MD','https://services.marylandcomptroller.gov/taxes/en/sales-and-use-tax-faqs?id=kb_article_view&sysparm_article=KB0010157','Maryland Comptroller: sales and use tax warranty FAQ');
  const mdVehicle = source('MD','https://mva.maryland.gov/your-mva-guide/businesses/bulletins-businesses/taxable-price','Maryland MVA: Taxable Price');
  rule('MD',repairContracts,false,'Optional warranty, maintenance or service agreement is not subject to sales tax; vehicle excise treatment is separate.',[md,mdVehicle],{conditions:['optional','separatelyStated']});
  rule('MD',['appearance'],null,'Protective coatings with built-in warranties enter the vehicle excise-tax base. Do not substitute the general product sales-tax rate.',[mdVehicle]);

  const me = source('ME','https://www.maine.gov/revenue/sites/maine.gov.revenue/files/inline-files/IB24%20FINAL%20Vehicle%20Dealers_2025_12_22.pdf','Maine Instructional Bulletin 24: Vehicle Dealers, 2026 guidance');
  rule('ME',repairContracts,null,'Covered automobile/truck service contracts are taxable, but vehicle-class eligibility must be established first.',[me]);

  const mi = source('MI','https://www.michigan.gov/-/media/Project/Websites/treasury/Newsletters/Treasury_Update_August_2017.pdf?rev=daee020c1f5e4be9b1c8c2f1ffc4c272','Michigan Treasury Update: Warranties and Extended Service Contracts, page 5');
  rule('MI',repairContracts,false,'Optional separately itemized warranty or maintenance contract is not taxable at sale; parts supplied later have separate treatment.',[mi],{conditions:['optional','separatelyStated']});

  const mn = source('MN','https://www.revenue.state.mn.us/guide/warranties-recalls-and-service-contracts-0','Minnesota Revenue: Warranties, Recalls, and Service Contracts');
  const mnVehicle = source('MN','https://www.revenue.state.mn.us/guide/motor-vehicle-sales','Minnesota Revenue: Motor Vehicle Sales');
  rule('MN',['vsc','dent','tire','key'],false,'Extended warranties covering unexpected repair costs are not taxable at sale.',[mn]);
  rule('MN',['maintenance'],true,'Prepaid oil changes/tire rotation with material taxable supplies are taxable at the general product rate plus applicable local tax.',[mn]);
  rule('MN',['appearance'],null,'Undercoating and similar charges with the vehicle use the motor-vehicle tax base; the general product rate can differ.',[mnVehicle]);

  const mo = source('MO','https://www.sos.mo.gov/cmsimages/adrules/csr/current/12csr/12c10-103.pdf','Missouri 12 CSR 10-103.600: separate optional warranties');
  rule('MO',repairContracts,false,'Separately stated optional service/maintenance contract is not taxable at sale; repair parts may be taxed when supplied.',[mo],{conditions:['optional','separatelyStated']});
  rule('MO',['appearance'],null,'Tax depends on whether the charge is for a physical coating or an optional service contract.',[mo]);

  const ms = source('MS','https://www.sos.ms.gov/adminsearch/ACCode/00000851c.pdf','Mississippi Title 35, Part IV, Subpart 11, Chapter 02, paragraphs 301-302');
  rule('MS',['vsc','dent','tire','key','maintenance'],null,'Vehicle service contracts can be exempt, but prepaid work restricted to specified dealerships is taxable. Verify the contract/provider.',[ms]);

  const nc = source('NC','https://www.ncdor.gov/sutb-2026pdf/open','North Carolina 2026 Sales and Use Tax Bulletin 61-6: Motor Vehicle Service Contracts');
  rule('NC',repairContracts,false,'Qualifying vehicle service contracts sold by dealers are exempt, including tires/wheels, dent repair, keys and maintenance.',[nc],{conditions:['dealerSoldMotorVehicleServiceContract']});
  rule('NC',['appearance'],null,'Dealer-sold paint/fabric service coverage may be exempt; sale/application of a coating is distinct. Verify the bundle.',[nc]);

  const ne = source('NE','https://revenue.nebraska.gov/sites/default/files/doc/legal/regs/1-074.pdf','Nebraska Regulation 1-074: Warranties and Guarantees');
  const neVehicle = source('NE','https://revenue.nebraska.gov/sites/default/files/doc/tax-forms/2025/salestax/f_6.pdf','Nebraska Form 6 instructions: taxable vehicle sales price, revision September 2025');
  rule('NE',allProtection,true,'Warranty/service agreements and applied protection are taxable; insurer contracts subject to premium tax are separate.',[ne,neVehicle]);
  rule('NE',['gap'],true,'GAP waiver contracts enter the taxable vehicle sales price. A true insurance policy requires separate review.',[neVehicle],{appliesTo:['FINANCE'],productScope:'gapWaiver'});

  const nj = source('NJ','https://www.nj.gov/treasury/taxation/pdf/pubs/sales/anj6.pdf','New Jersey Publication ANJ-6: Auto Repair Shops and Sales Tax');
  const njLease = source('NJ','https://www.nj.gov/treasury/taxation/mvleasetrans.shtml','New Jersey: Motor Vehicle Lease Tax Base, GAP distinction');
  rule('NJ',allProtection,true,'Repair/maintenance agreements, extended warranties and physical appearance products are taxable.',[nj]);
  rule('NJ',['gap'],null,'GAP supplied by a leasing company and third-party insurance are taxed differently; verify product and transaction.',[njLease]);

  const ny = source('NY','https://www.tax.ny.gov/pubs_and_bulls/tg_bulletins/st/service_contracts.htm','New York Tax Bulletin ST-836: Service Contracts and Extended Warranties');
  const nyDealer = source('NY','https://www.tax.ny.gov/pdf/publications/sales/pub838.pdf','New York Publication 838: A Guide to Sales Tax for Automobile Dealers');
  rule('NY',allProtection,true,'Vehicle repair/maintenance contracts and physical appearance products are taxable.',[ny,nyDealer]);
  rule('NY',['gap'],false,'Reasonable, separately stated GAP insurance is excluded from the taxable purchase receipt.',[nyDealer],{appliesTo:['FINANCE'],conditions:['separatelyStated','reasonableCharge']});
  states.NY.jurisdictionNote = 'Motor dealer warranty/service contracts generally use the customer residence rate, not the store rate.';

  const nv = source('NV','https://tax.nv.gov/wp-content/uploads/2024/10/Nevada-Tax-Notes-201-October-2024.pdf','Nevada Tax Notes 201: Service or Maintenance Contracts');
  rule('NV',repairContracts,null,'Separate optional contracts can be exempt, but Nevada treats certain contracts negotiated with the vehicle price as mandatory/taxable. Verify how the contract is sold.',[nv]);

  const nd = source('ND','https://www.tax.nd.gov/sites/www/files/documents/guidelines/business/sales-use/gl-21983.pdf','North Dakota Tax Commissioner: Repair Services Guideline');
  rule('ND',repairContracts,false,'Optional separately stated warranty, maintenance or service contracts are not taxable at sale; mandatory coverage differs.',[nd],{conditions:['optional','separatelyStated']});

  const ok = source('OK','https://oklahoma.gov/content/dam/ok/en/tax/documents/resources/rules-and-policies/agency-rules/2026/Chapter65-SalesandUseTax-2026.pdf','Oklahoma 2026 rules, 710:65-19-365: Extended warranty');
  rule('OK',repairContracts,false,'Optional separately priced extended warranty/maintenance agreement is not part of taxable gross proceeds.',[ok],{conditions:['optional','separatelyStated']});
  rule('OK',['appearance'],null,'Applied product and optional service-contract treatment differ. Verify the appearance package.',[ok]);

  const oh = source('OH','https://tax.ohio.gov/business/sales-and-use-tax/motor-vehicles','Ohio Taxation: Sales Tax for Motor Vehicles');
  const ohServices = source('OH','https://tax.ohio.gov/business/sales-and-use-tax/taxability','Ohio Taxation: Sales and Use Taxability');
  rule('OH',allProtection,true,'Vehicle protection, warranty and maintenance charges are taxable; the collection channel differs for later contract sales.',[oh,ohServices]);

  const pa = source('PA','https://revenue-pa.custhelp.com/app/answers/detail/a_id/2399','Pennsylvania Revenue Answer 2399: Extended warranties, updated May 2026');
  const paGap = source('PA','https://revenue-pa.custhelp.com/app/answers/detail/a_id/2047','Pennsylvania Revenue Answer 2047: GAP coverage, updated March 2026');
  rule('PA',repairContracts,true,'Maintenance, service and warranty contracts are taxable prepayments for services to property.',[pa]);
  rule('PA',['appearance'],null,'The verified rule covers service contracts; confirm the applied-product or warranty composition of the appearance package.',[pa]);
  rule('PA',['gap'],false,'GAP insurance on a vehicle purchase is not taxable. GAP with a vehicle lease is taxable.',[paGap],{appliesTo:['FINANCE']});

  const ri = source('RI','https://rules.sos.ri.gov/regulations/part/280-20-70-2','Rhode Island active rule 280-RICR-20-70-2: Optional Service, Maintenance and Extended Warranty Contracts');
  rule('RI',repairContracts,false,'Optional separately stated service/maintenance or extended warranty contract is not taxable on a purchase; lessor charges differ.',[ri],{conditions:['optional','separatelyStated']});

  const sc = source('SC','https://www.dor.sc.gov/sites/dor/files/Documents/Policy%20Manuals/sales-and-use-tax-auto-and-truck-dealers-guide.pdf','South Carolina 2026 Sales and Use Tax Guide for Automobile and Truck Dealers, section III');
  rule('SC',['vsc'],false,'Vehicle-wide or integral major-component extended warranty/service contract is exempt; nonintegral component plans differ.',[sc],{conditions:['wholeVehicleOrIntegralMajorComponent']});
  rule('SC',['gap'],false,'Separately stated GAP waiver within the financing agreement is excluded from sales tax and infrastructure maintenance fee.',[sc],{appliesTo:['FINANCE'],conditions:['separatelyStated','financingAgreement']});
  rule('SC',['appearance','dent','tire','key','maintenance'],null,'Component scope, timing and the vehicle infrastructure-maintenance fee affect treatment. Verify the specific product.',[sc]);

  const sd = source('SD','https://dor.sd.gov/media/jm4h1lr3/motor-vehicle-repairs-services.pdf','South Dakota Revenue: Motor Vehicle Repairs and Services');
  rule('SD',repairContracts,null,'Extended service contracts sold with the vehicle use motor-vehicle excise tax; later sales use sales tax. Verify transaction timing and the applicable tax.',[sd]);

  const tx = source('TX','https://comptroller.texas.gov/taxes/publications/96-254/total-consideration.php','Texas Motor Vehicle Tax Guide: Total Consideration, March 2026');
  const txRepair = source('TX','https://comptroller.texas.gov/taxes/publications/94-113.php','Texas Motor Vehicle Repairs, Remodels and Maintenance');
  rule('TX',repairContracts,false,'Separately stated optional service/warranty or maintenance contract is excluded at sale; covered parts have separate tax treatment.',[tx,txRepair],{conditions:['optional','separatelyStated']});
  rule('TX',['gap'],false,'Separately stated insurance/debt-cancellation agreement is excluded from motor-vehicle taxable consideration.',[tx],{appliesTo:['FINANCE'],conditions:['separatelyStated']});
  rule('TX',['appearance'],null,'An applied coating at vehicle sale can enter the motor-vehicle tax base; a service-contract-only plan differs. Verify rate/bundle.',[tx]);

  const tn = source('TN','https://www.tn.gov/content/dam/tn/revenue/documents/tax_manuals/auto-dealership-guide.pdf','Tennessee Revenue: Automobile Dealership Guide');
  rule('TN',repairContracts,true,'Vehicle warranty/service and maintenance contracts are taxable separately from the vehicle, without the local single-article cap.',[tn]);
  states.TN.jurisdictionNote = 'Use the total product rate on the full contract price. Vehicle single-article tax limits do not apply to separately sold contracts.';

  const ky = source('KY','https://taxanswers.ky.gov/Sales-and-Excise-Taxes/Pages/Extended-Warranty-Services-FAQs.aspx','Kentucky Revenue: Extended Warranty Services FAQs');
  rule('KY',['vsc','dent','tire','key'],true,'Extended warranty contracts sold by dealers are taxable at contract sale, including qualifying sales to nonresidents.',[ky]);
  rule('KY',['gap'],false,'GAP insurance is not subject to sales tax.',[ky],{appliesTo:['FINANCE']});
  rule('KY',['appearance'],null,'Applied paint protection sold with a vehicle uses motor-vehicle usage tax; standalone application uses sales tax.',[ky]);

  const ut = source('UT','https://tax.utah.gov/forms-pubs/pub-05/','Utah Publication 5: Vehicle and Watercraft Dealers, July 2026');
  const utPrevious = source('UT','https://files.tax.utah.gov/tax/forms/2025/pub-05.pdf','Utah Publication 5: prior 2025 version, GAP distinction');
  rule('UT',repairContracts,true,'Service plans and extended warranties are taxable when sold; apply the appropriate product rate.',[ut]);
  rule('UT',['gap'],null,'Current and prior official Publication 5 versions conflict on GAP. Obtain a verified current treatment before setting this automatically.',[ut,utPrevious],{appliesTo:['FINANCE']});

  const va = source('VA','https://www.tax.virginia.gov/laws-rules-decisions/rulings-tax-commissioner/18-152','Virginia Tax ruling 18-152: vehicle warranty tax base');
  const vaInsurance = source('VA','https://www.tax.virginia.gov/laws-rules-decisions/rulings-tax-commissioner/23-115','Virginia Tax ruling 23-115: obligor and insurance distinction');
  rule('VA',repairContracts,null,'Parts-and-labor contracts generally have a 50% taxable base; labor-only, parts-only and insurer-issued contracts differ.',[va,vaInsurance]);

  const wa = source('WA','https://dor.wa.gov/forms-publications/publications-subject/tax-topics/third-party-service-contracts-andor-warranty-contracts-sold-motor-vehicle-sales-or-leases','Washington DOR: Vehicle service contracts and warranties');
  const waMaintenance = source('WA','https://dor.wa.gov/education/industry-guides/auto-dealers/maintenance-agreements-contracts','Washington DOR: Auto dealer maintenance agreements');
  rule('WA',repairContracts,true,'Vehicle service/maintenance contracts and warranties are taxable retail sales; separately stated plans exclude the additional vehicle levy.',[wa,waMaintenance]);
  rule('WA',['appearance'],null,'Applied coating can enter the vehicle sales-tax base; a separate warranty follows different additional-vehicle-tax treatment.',[wa]);
  states.WA.jurisdictionNote = 'Contract sales are sourced where the buyer receives documents, usually the dealer. Use the product rate excluding the separate vehicle levy.';

  const wi = source('WI','https://www.revenue.wi.gov/DOR%20Publications/pb202.pdf','Wisconsin Publication 202: Motor Vehicle Sales, Leases and Repairs');
  rule('WI',repairContracts,true,'Contracts on vehicles subject to Wisconsin sales/use tax are taxable. Exempt vehicles require separate review.',[wi]);
  rule('WI',['appearance'],null,'Verify whether the charge is for an applied coating or a separate coverage agreement, and confirm underlying vehicle taxability.',[wi]);

  const wv = source('WV','https://apps.sos.wv.gov/adlaw/csr/readfile.aspx?DocId=20952&Format=PDF','West Virginia rule 110-15-63: Warranties');
  rule('WV',repairContracts,null,'Warranty charges are generally taxable, but premium-tax and vehicle-title-tax treatment can displace sales tax.',[wv]);

  const vt = source('VT','https://tax.vermont.gov/sites/tax/files/documents/GB-1161.pdf','Vermont GB-1161: Auto Repair');
  rule('VT',repairContracts,null,'Vermont allows plan-sale or fulfillment tax treatment in relevant cases. Verify the provider plan rather than assuming a universal flag.',[vt]);

  for (const [code,url,title] of [
    ['NH','https://www.revenue.nh.gov/faq/does-new-hampshire-have-sales-tax','New Hampshire DRA: No general sales tax'],
    ['OR','https://www.oregon.gov/dor/programs/businesses/Pages/Sales-tax.aspx','Oregon DOR: Sales Tax in Oregon'],
    ['DE','https://revenue.delaware.gov/business-tax-forms/doing-business-in-delaware/step-4-gross-receipts-taxes/','Delaware Revenue: Gross Receipts Taxes'],
    ['MT','https://revenue.mt.gov/taxes/general-sales-tax','Montana Revenue: Sales Tax Guidance']
  ]) {
    const id = source(code,url,title);
    rule(code,categories,false,'No general state/local sales tax on these separately sold products. Vehicle title/privilege and other special taxes are separate.',[id]);
  }
  const ak = source('AK','https://www.commerce.alaska.gov/web/dcra/localgovernmentresourcedesk/taxationassessment/salestax.aspx','Alaska local government guidance: municipal sales taxes');
  rule('AK',categories,null,'Alaska has no state sales tax, but municipalities set local rates and taxability. Local jurisdiction must be verified.',[ak]);
  const la = source('LA','https://revenue.louisiana.gov/tax-education-and-faqs/faqs/sales-tax-reform/are-repairs-and-maintenance-to-tangible-personal-property-taxable/','Louisiana Revenue: repair and maintenance taxability');
  rule('LA',allProtection,null,'Repair/maintenance work is taxable, but this does not establish the sale treatment of this protection contract. Verify the contract and parish.',[la]);

  const hi = source('HI','https://tax.hawaii.gov/get/','Hawaii Department of Taxation: General Excise Tax');
  rule('HI',categories,null,'Hawaii uses business general excise tax, with distinct pass-on and insurance-commission treatment. A standard sales-tax flag cannot infer the proper treatment.',[hi]);
  const nm = source('NM','https://www.tax.newmexico.gov/businesses/gross-receipts-overview/','New Mexico Taxation and Revenue: Gross Receipts Tax Overview');
  rule('NM',categories,null,'New Mexico uses gross receipts tax imposed on the business. Verify contract deductions, tax base and pass-on treatment instead of assuming ordinary sales tax.',[nm]);

  globalThis.VXProtectionTaxRules = Object.freeze({
    version: checkedAt, checkedAt, categories: Object.freeze(categories),
    scope: 'Optional separately priced consumer dealer products; finance/cash only unless a rule explicitly says otherwise.',
    ratePolicy: 'Keep the approved total product tax rate. State base rates are not automatically substituted.',
    states
  });
})();
