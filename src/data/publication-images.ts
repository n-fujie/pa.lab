// Images shown on a publication page, chosen to match the work's content.
export type PublicationImage = { src: string; alt: string; width: number; height: number };

const img = (n: number, alt: string): PublicationImage => ({ src: `/images/front/xenoscience-0${n}.webp`, alt, width: 1672, height: 941 });

export const publicationImages: Record<string, PublicationImage[]> = {
  // Material reconfiguration: crystalline growth inside transparent machinery.
  "zenodo-23536742": [img(1, "Crystalline matter forming inside dense transparent machinery")],
  // Planetary-scale observation: an orbital apparatus above the Earth.
  "zenodo-24549661": [img(2, "An orbital apparatus with crystalline modules above the Earth")],
  // Human-system energy independence: a geothermal installation.
  "zenodo-23330323": [img(3, "A geothermal installation of pipes and frames among steaming mountains")],
  // Non-human sensing in the field.
  "zenodo-24718726": [img(4, "A legged sensor rover with an antenna dish in the desert")],
  // A city-scale scientific installation.
  "zenodo-23429467": [
    img(5, "A desert installation of frames and transparent tubes carrying rock"),
    img(6, "Transparent conduits and processing modules across a desert installation"),
  ],
  // The reproduction of scientific conditions: material processed by machinery.
  "zenodo-24640445": [img(7, "Rock being processed inside dense machinery")],
};
