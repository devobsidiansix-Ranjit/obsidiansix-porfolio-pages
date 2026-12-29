// Client websites from the "Websites portfolio" sheet. Each has a silent scroll loop and a poster in
// public/websites. Technology comes from the sheet; where the sheet left it blank it was read off the live site.

export type Tech = 'WordPress' | 'Next.js' | 'React' | 'MERN' | 'Shopify' | 'PHP & jQuery' | 'HTML & JS';
export type Site = { id: string; name: string; niche: string; tech: Tech; url: string };

export const SITES: Site[] = [
  { id: 'abcapital', name: 'AB Capital', niche: 'Finance', tech: 'WordPress', url: 'https://abcapital.ae/' },
  { id: 'hotel-bhopal-inn', name: 'Hotel Bhopal Inn', niche: 'Hospitality', tech: 'React', url: 'https://hotelbhopalinn.com/' },
  { id: 'pachmarhi-ayurveda', name: 'Pachmarhi Ayurveda', niche: 'Healthcare store', tech: 'MERN', url: 'https://www.pachmarhiayurveda.com/' },
  { id: '4d-contracting', name: 'Fourth Dimension', niche: 'Contracting', tech: 'Next.js', url: 'https://www.4dgcc.com/' },
  { id: 'nature-republic', name: 'Nature Republic Irvine', niche: 'Skincare store', tech: 'Shopify', url: 'https://nrirvine.com/' },
  { id: 'journey-lane', name: 'Journey Lane', niche: 'Travel & tourism', tech: 'HTML & JS', url: 'https://journeylanetravelandtourism.com/' },
  { id: 'apasya', name: 'Apasya', niche: 'Herbs & spices', tech: 'React', url: 'https://www.apasya.in/' },
  { id: 'wealthix', name: 'Wealthix Advisors', niche: 'Finance', tech: 'Next.js', url: 'https://wealthixadvisors.ae/' },
  { id: 'shim', name: 'SHIM', niche: 'Education', tech: 'WordPress', url: 'https://www.shim.co.in/' },
  { id: 'metafx', name: 'Meta-FX', niche: 'Trading', tech: 'MERN', url: 'https://www.metafx.pro/' },
  { id: 'musawwir-art', name: 'Musawwir Art', niche: 'Art gallery', tech: 'React', url: 'https://musawwirart.com/' },
  { id: 'softcentric', name: 'Softcentric Technology', niche: 'IT services', tech: 'Next.js', url: 'https://softcentrictechnology.com/' },
  { id: 'sweet-protection', name: 'Sweet Protection', niche: 'Apparel store', tech: 'Shopify', url: 'https://www.sweetprotection.com/eu/en/' },
  { id: 'euro-future', name: 'Euro Future', niche: 'Study abroad', tech: 'React', url: 'https://eurofutureconsulting.com/' },
  { id: 'ayursparsha', name: 'Ayur Sparsha', niche: 'Ayurvedic clinic', tech: 'PHP & jQuery', url: 'https://ayursparshauae.com/' },
  { id: 'aia-india', name: 'AIA India', niche: 'Industry association', tech: 'Next.js', url: 'https://www.aia-india.org/' },
  { id: 'orange-circle', name: 'The Orange Circle', niche: 'Private community', tech: 'React', url: 'https://theorangecircle.social/' },
  { id: 'suhana-tours', name: 'Suhana Tours', niche: 'Travel & tourism', tech: 'Next.js', url: 'https://www.suhanatoursandtravels.com/' },
  { id: 'einvoice-asp', name: 'E-Invoice ASP', niche: 'Tax compliance', tech: 'React', url: 'https://einvoiceasp.com/' },
  { id: 'quikdsp', name: 'Quik Delivery', niche: 'Logistics', tech: 'React', url: 'https://www.quikdsp.com/' },
  { id: 'ab-company-formation', name: 'AB Company Formation', niche: 'Business setup', tech: 'Next.js', url: 'https://companyformation.abcapitalglobal.com/' },
  { id: 'sars-nutrition', name: 'SARS Nutrition', niche: 'Livestock nutrition', tech: 'React', url: 'https://sarsnutritionindia.com/' },
  { id: 'wealthix-accounting', name: 'Wealthix Accounting', niche: 'Accounting', tech: 'HTML & JS', url: 'https://accounting.wealthixadvisors.ae/' },
];

const ORDER: Tech[] = ['WordPress', 'Next.js', 'React', 'MERN', 'Shopify', 'PHP & jQuery', 'HTML & JS'];
export const TECHS = ORDER.map((t) => ({ tech: t, count: SITES.filter((s) => s.tech === t).length })).filter((t) => t.count);
