// All the text content of the site that changes over time lives here.
// To add a person or a partner, copy one of the lines below and edit it.

export interface Person {
  name: string;
  role: string;
  linkedin?: string;
  github?: string;
  scholar?: string; // Google Scholar
  photo?: string; // file inside public/people/, written as "people/name.jpg" (no leading slash)
}

export interface Partner {
  name: string;
  logo: string; // file inside public/logos/, written as "logos/name.png" (no leading slash)
  url?: string;
}

export const team: Person[] = [
  {
    name: "Theo Angelopoulos",
    role: "Team Leader, Software Engineer",
    linkedin: "https://www.linkedin.com/in/theo-angelopoulos-296307302/",
    github: "https://github.com/The0ulis",
  },
  {
    name: "Nikos Alvanidis",
    role: "Mechatronics Engineer",
    linkedin: "https://www.linkedin.com/in/nikolas-alvanidis/",
    github: "https://github.com/2nalv",
  },
  {
    name: "Ilias Vlamis",
    role: "Software Engineer",
    github: "https://github.com/Vlaggi",
  },
  {
    name: "George Kokkinos",
    role: "Software Engineer",
    linkedin: "https://www.linkedin.com/in/g-kokkinos/",
    github: "https://github.com/g-kokkinos",
  },
];

export const advisors: Person[] = [
  {
    name: "Charalampos Patrikakis",
    role: "Faculty Supervisor & CoNSeRT Director",
    photo: "people/chpatr.jpg",
    linkedin: "https://www.linkedin.com/in/charalampos-patrikakis-9a52855/",
    scholar: "https://scholar.google.com/citations?user=sxSAHroAAAAJ&hl=el",
  },
  {
    name: "Antonios-Periklis Michalopoulos",
    role: "PhD Candidate, CoNSeRT Researcher",
    linkedin: "https://www.linkedin.com/in/antonios-periklis-michalopoulos/",
    scholar: "https://scholar.google.com/citations?user=FkyF46EAAAAJ&hl=en",
  },
];

export const mentors: Person[] = [
  {
    name: "Grigoris Nikolaou",
    role: "Mentor",
    photo: "people/gnik.png",
    linkedin: "https://www.linkedin.com/in/gnikolaou/",
    scholar: "https://scholar.google.com/citations?user=Sergv50AAAAJ&hl=en",
  },
];

export const academicPartners: Partner[] = [
  { name: "ΠΑΔΑ", logo: "logos/uniwalogo.png", url: "https://elke.uniwa.gr/en/home/" },
  { name: "Εργαστήριο Consert", logo: "logos/consertlogo.png", url: "https://consert.uniwa.gr/" },
  { name: "IEEE SB UniWA", logo: "logos/ieeeuniwasblogo.png", url: "https://ieeesb.uniwa.gr/en" },
];

// Placeholders: if the logo file is missing, the name is shown as text instead.
export const sponsors: Partner[] = [
  { name: "RoAR", logo: "logos/sponsor1.png", url: "https://example.com" },
  { name: "RoAR", logo: "logos/sponsor2.png", url: "https://example.com" },
];
