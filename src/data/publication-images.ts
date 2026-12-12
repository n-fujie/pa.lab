// Images shown on a publication page, chosen to match the work's content.
export type PublicationImage = { src: string; alt: string; width: number; height: number; video?: string };

const img = (n: number, alt: string): PublicationImage => ({ src: `/images/front/xenoscience-${String(n).padStart(2, "0")}.webp`, alt, width: 1672, height: 941 });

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
    { src: "/video/xenoscience-city.jpg", video: "/video/xenoscience-city.mp4", alt: "Moving view of a desert installation of frames and transparent tubes carrying rock", width: 1280, height: 738 },
    img(5, "A desert installation of frames and transparent tubes carrying rock"),
    img(6, "Transparent conduits and processing modules across a desert installation"),
  ],
  // The reproduction of scientific conditions: material processed by machinery.
  "zenodo-24640445": [img(7, "Rock being processed inside dense machinery")],
  // Revising observability: cameras and calibration targets in the field.
  "zenodo-23062895": [img(8, "Robotic arms, cameras and calibration targets on a desert test grid"), img(16, "Revised phenomenon classification and updated observation criteria beside sensor modules")],
  // Material operability: a quarry worked by transparent conduits.
  "zenodo-23639393": [img(9, "Transparent conduits carrying rock out of a deep layered quarry")],
  // Embodied sensors and energy generation.
  "zenodo-24150936": [img(10, "A robotic arm handling crystal cubes beside iridescent sensor panels at dusk")],
  // Conditions for scientific self-reproduction: machines building machines.
  "zenodo-23358621": [img(11, "Robotic arms assembling machine modules and rock samples in a desert works"), img(18, "A large camera rig tested against a greyscale resolution chart")],
  // Xenophysics: mapping, capture and recording.
  "zenodo-24640250": [img(12, "A robotic arm and cameras around a screen showing a lattice model")],
  // Autonomous experiment: sensor masts and measurement.
  "zenodo-22894432": [img(13, "Sensor masts, a measuring station and a legged robot across a desert plain")],
  // The experimental construction of Xenoscience.
  "zenodo-23470487": [img(14, "Rovers, a robotic arm and a calibration chart at a desert construction site")],
  // AI sensor formation: sensor heads and lenses.
  "zenodo-23364515": [img(15, "Sensor heads with large lenses beside a calibration target")],
  // Xenoscientific sensing system.
  "zenodo-23613537": [img(17, "A sensor station with a robotic arm, calibration panels and signal displays")],
  // Human-independent reproduction: calibration, replacement and a successor body.
  "zenodo-22721226": [img(19, "Independent calibration, a replacement unit and a successor research body under assembly")],
  // Total observation through capture and recording.
  "zenodo-24578082": [img(20, "A machine enclosed in a transparent case, watched by cameras on masts")],
  // Stellar operationalization of science.
  "zenodo-23214698": [img(21, "Segmented mirror towers and instruments across a desert plain")],
  // Historical calibration in autonomous sensor science.
  "zenodo-23331472": [img(22, "A laser line running between calibration targets across a field of sensors")],
  // XenoBody: the material continuation of robotic action.
  "zenodo-23436093": [img(23, "A legged frame walking beneath a large machine structure")],
  // Philosophical AI: robotics development.
  "zenodo-23454884": [img(24, "Robotic arms assembling a machine beside signal monitors")],
  // Observational equivalence and interventional identifiability.
  "zenodo-23974818": [img(25, "A stereo camera and a robotic arm over calibration tiles")],
  // Ziran System: distributed observation and reconfiguration.
  "zenodo-23190558": [img(26, "A robotic arm placing a module into a machine, with calibration targets across the field")],
  // Beyond the search for minimal life: extraterrestrial configurations.
  "zenodo-23318612": [img(27, "Glass domes and a rock sample in a transparent case at dusk")],
  // Planetary-scale total observation.
  "zenodo-24687030": [img(28, "Sensor panels along a cliff and across a valley at sunset")],
};
