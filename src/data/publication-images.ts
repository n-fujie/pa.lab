// Images shown on a publication page, chosen to match the work's content.
export type PublicationImage = { src: string; alt: string; width: number; height: number; video?: string; caption?: string };

const img = (n: number, alt: string, caption?: string): PublicationImage => ({ src: `/images/front/xenoscience-${String(n).padStart(2, "0")}.webp`, alt, width: 1672, height: 941, caption });

// Plates from "Xenoscience: A Photobook of the Research Phases" (Naoto Fujie / P/A Institute).
const plate = (num: string, title: string, text: string): PublicationImage => ({ src: `/images/front/plates/plate-${num.replace(".", "-")}.webp`, alt: title, width: 1672, height: 941, caption: `Plate ${num} · ${title}. ${text}` });

export const publicationImages: Record<string, PublicationImage[]> = {
  // Project Federa Operaexgenesis: a walled, surveilled city and an open settlement divided by a launch.
  "pp-FUJPFO-2": [{ src: "/images/front/project-federa.webp", alt: "Project Federa Operaexgenesis: a walled city of queues and cameras on one side of a rocket launch, an open valley of settlers, wetlands and wind turbines on the other", width: 1672, height: 941 }],
  // Material reconfiguration: crystalline growth inside transparent machinery.
  "zenodo-23536742": [img(1, "Crystalline matter forming inside dense transparent machinery")],
  // Planetary-scale observation: an orbital apparatus above the Earth.
  "zenodo-24549661": [img(2, "An orbital apparatus with crystalline modules above the Earth")],
  // Human-system energy independence: a geothermal installation.
  "zenodo-23330323": [img(3, "A geothermal installation of pipes and frames among steaming mountains", "Plate 07.03 · Where the Ground Vents. Steam rises among the porous rocks and pipes. With the shared line closed, test the same rock through exposed and sheltered inlets. Does the reading change with the rock or with condensate in the line?")],
  // Non-human sensing in the field.
  "zenodo-24718726": [img(4, "A legged sensor rover with an antenna dish in the desert")],
  // A city-scale scientific installation.
  "zenodo-23429467": [
    { src: "/video/xenoscience-city.jpg", video: "/video/xenoscience-city.mp4", alt: "Moving view of a desert installation of frames and transparent tubes carrying rock", width: 1280, height: 738 },
    img(5, "A desert installation of frames and transparent tubes carrying rock", "Plate 04.01 · One Feed Through Several Units. Follow a charge of grains from the clear line to the first junction. If the coarse fraction lodges there, both branches inherit the loss. Where can the station retain a sample upstream?"),
    img(6, "Transparent conduits and processing modules across a desert installation", "Plate 04.03 · The Shared Header. Several receivers draw from a common route. Close one junction and feed one receiver locally. Which loss follows the shared header and which follows the individual receiver?"),
  ],
  // The reproduction of scientific conditions: material processed by machinery.
  "zenodo-24640445": [img(7, "Rock being processed inside dense machinery", "Plate 09.01 · One Response, Two Fracture Networks. Porous blocks with different internal connections could return the same pulse to the fixed receivers. Which next contact could separate the two accounts?")],
  // Revising observability: cameras and calibration targets in the field.
  "zenodo-23062895": [img(8, "Robotic arms, cameras and calibration targets on a desert test grid"), img(16, "Revised phenomenon classification and updated observation criteria beside sensor modules", "Plate 01.01 · Three Receivers for One Signal. Three receiver heads lie beside their mounts. Give each the same target and input. Which difference follows the receiver when its position is exchanged with its neighbour?")],
  // Material operability: a quarry worked by transparent conduits.
  "zenodo-23639393": [img(9, "Transparent conduits carrying rock out of a deep layered quarry")],
  // Embodied sensors and energy generation.
  "zenodo-24150936": [img(10, "A robotic arm handling crystal cubes beside iridescent sensor panels at dusk")],
  // Conditions for scientific self-reproduction: machines building machines.
  "zenodo-23358621": [img(11, "Robotic arms assembling machine modules and rock samples in a desert works", "Plate 06.02 · What the Field Bench Can Make. Withhold the finished receiver mounts on this bench. Can the station form an alternative seat from local stock? Retain its feed, tool path and rejected parts for comparison with a supplied spare."), img(18, "A large camera rig tested against a greyscale resolution chart")],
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
  "zenodo-23331472": [img(22, "A laser line running between calibration targets across a field of sensors", "Plate 06.03 · Back on the Reference Line. Test the field-built seat and the stocked seat on the same alignment targets. Exchange the receiver heads and repeat at a second distance. Which error follows the new seat?")],
  // XenoBody: the material continuation of robotic action.
  "zenodo-23436093": [img(23, "A legged frame walking beneath a large machine structure", "Plate 05.03 · The Independent Field Station. Send masked samples and the sealed prediction to a second station. Weigh the fine fractions against its own mass reference before opening the prediction. Withdraw only that reference in a separate run.")],
  // Philosophical AI: robotics development.
  "zenodo-23454884": [img(24, "Robotic arms assembling a machine beside signal monitors")],
  // Observational equivalence and interventional identifiability.
  "zenodo-23974818": [img(25, "A stereo camera and a robotic arm over calibration tiles")],
  // Ziran System: distributed observation and reconfiguration.
  "zenodo-23190558": [img(26, "A robotic arm placing a module into a machine, with calibration targets across the field", "Plate 06.01 · A Receiver Above Its Mount. The arm holds a receiver above the open mount. Fit a stocked unit and measure its alignment against the checkered targets. Once the last spare is used, what receiving surface can the station build locally?")],
  // Beyond the search for minimal life: extraterrestrial configurations.
  "zenodo-23318612": [img(27, "Glass domes and a rock sample in a transparent case at dusk")],
  // Planetary-scale total observation.
  "zenodo-24687030": [img(28, "Sensor panels along a cliff and across a valley at sunset")],
  // Photobook plate 01.02.
  "zenodo-24079742": [plate("01.02", "One Contact at the Crack", "At the edge of the basalt, each spring bears on a different point. Apply a known displacement twice at one tip, then at its neighbour. How much of the difference comes from the contact itself?")],
  // Photobook plate 01.03.
  "zenodo-24745210": [plate("01.03", "Two Footings, One Shaker", "Both pickups touch the same rock. Shake the instrument frame while the second pickup rests on its own footing. Which displacement follows the mount when the tips are exchanged?")],
  // Photobook plate 02.01.
  "zenodo-24457270": [plate("02.01", "Two Ways to Find the Crest", "The aperture sees the ridge ahead of the spring fingers that touch it. Move one ridge past both at a known speed and record the interval between the optical and contact events.")],
  // Photobook plate 02.02.
  "zenodo-24562364": [plate("02.02", "The Buried Aperture", "Sand obscures the window while the fingers still touch a pebble. Isolate each path in turn. Which signal can still guide the lip back to the ridge?")],
  // Photobook plate 02.03.
  "zenodo-24620364": [plate("02.03", "The Interval Before the Lip Turns", "Hold the event count fixed and vary the delay between sight and touch. Compare the steering trace of a spiking controller with that of a contact-only controller under the same disturbance.")],
  // Photobook plate 03.01.
  "zenodo-23591749": [plate("03.01", "Power Along the Quarry Face", "The cliff stations reach exposed beds at different heights. Trace power from the arrays on the ridge to one sampler, then trace the route by which it sheds heat. Which link does it share with the next station?")],
  // Photobook plate 03.02.
  "zenodo-22126276": [plate("03.02", "The Open Thermal Joint", "The power leads remain seated while one heat strap clears its radiator. Run a known calculation before and after restoring the thermal joint. Which results remain within the reference tolerance?")],
  // Photobook plate 03.03.
  "zenodo-23130980": [plate("03.03", "Restart Before the Wet Front", "Can the restarted station return a known result within tolerance before the wet front passes the sampling gate? The recorder on a separate supply sets the deadline.")],
  // Photobook plate 04.02.
  "zenodo-22270340": [plate("04.02", "The Opaque Coupling", "A loaded glass section ends at a metal housing. Send a known mixture through, retain an inlet sample and compare the size fractions recovered on the other side.")],
  // Photobook plate 05.01.
  "zenodo-23058424": [plate("05.01", "A Prediction Before the First Cut", "Seal the station's prediction that wet tiles will retain more dust after drying. Under equal exposure, repeated wet and dry collections that agree within a preset margin would prompt the station to revise that explanation.")],
  // Photobook plate 05.02.
  "zenodo-22876556": [plate("05.02", "Restart Without the External Selector", "If the loads agree, interrupt external site selection. Can the station propose a cut across a wind shadow and predict which side holds more fines? Give an ordinary adaptive selector the same sites, time and material.")],
  // Photobook plate 07.01.
  "zenodo-22911255": [plate("07.01", "Sand in the Circuit", "Follow a loaded tube through the ring toward the next tower. If wind buries that crossing, which stations can still collect grains and check them against a local reference?")],
  // Photobook plate 07.02.
  "zenodo-24588579": [plate("07.02", "Grains at the Dune Edge", "Stones fill the clear tube beside the dune. Sample the bed, the intake and the far receiver before and after sand covers a junction. Which grain sizes are lost in transit, and which were scarce in the bed?")],
  // Photobook plate 08.01.
  "zenodo-22880096": [plate("08.01", "The Terrestrial Baseline", "At the desert stations, send a known grain mixture down a measured length of line. Seal the reference mixture and the permitted error for each size fraction before transferring the procedure.")],
  // Photobook plate 08.02.
  "zenodo-22544462": [plate("08.02", "A Line Across the Crater", "On the Moon, repeat the collection under local gravity. Track which grains reach the receiver before shadow closes the run, and how much power the transfer consumes.")],
  // Photobook plate 08.03.
  "zenodo-22674514": [plate("08.03", "What Survives the Journey", "Compare the returned cassette with a reference held independently in orbit. Record the transfer delay and the fraction lost en route. Which part of the ground measurement can still be repeated?")],
  // Photobook plate 09.02.
  "zenodo-23065414": [plate("09.02", "Where the Next Contact Belongs", "Place a contact where rival accounts predict different arrival times. Record how the station formed that placement rule. Give an ordinary adaptive selector the same contacts, material and time.")],
  // Photobook plate 09.03.
  "zenodo-23041279": [plate("09.03", "A Test Across an Air Gap", "On a fresh slab, seal the predicted order of arrivals. Read the motion independently across the air gap before opening the seam. Does the new operation distinguish cases the old row merged?")],
  // Photobook plate 10.01.
  "zenodo-22885309": [plate("10.01", "Wind Chooses the Brine Intake", "A wind-built ripple sets the profile of the seated key. Let that profile choose the brine intake. Does it separate seep paths the brine station previously pooled?")],
  // Photobook plate 10.02.
  "zenodo-23255879": [plate("10.02", "Brine Sets the Wind Inlet", "A slowly grown salt coupon sets the height of the wind inlet. On the wind station's faster clock, do gusts that used to leave the same deposit now give different catches?")],
  // Photobook plate 10.03.
  "zenodo-22971351": [plate("10.03", "One Bridge Withdrawn", "The wind key remains seated while the stepped salt key is out. Retest, restore the salt key, then reverse the withdrawal. Which distinctions return at each site on its own clock?")],
  // Photobook plate 11.01.
  "zenodo-23149114": [plate("11.01", "The Rack After the Slab Opens", "The rack once traced cracks from pulse arrivals. Where a break exposes a junction, test whether direct tracing gives the same crossing with the rack disconnected.")],
  // Photobook plate 11.02.
  "zenodo-22740558": [plate("11.02", "The Fracture on the Open Face", "Trace the crossing on the exposed face, then follow it under the intact skin. Does the same surface trace allow two routes inside? Record where direct reading loses the distinction.")],
  // Photobook plate 11.03.
  "zenodo-22942402": [plate("11.03", "A Reading Under the Intact Skin", "Seal the predicted order of arrivals, then tap the intact block. Repeat on a fresh block and compare with a separately calibrated pickup pair. Which part of the old rack's task has returned?")],
  // Photobook plate 12.01.
  "zenodo-23086467": [plate("12.01", "The Limit of a Trace", "Two traces converge at the surface. Their separate continuations remain unresolved here. This plate records a limit of observation at the reserved position.")],
  // Photobook plate 12.02.
  "zenodo-24737831": [plate("12.02", "An Interval Without a Record", "The scoured contact preserves beds on either side of an interval whose deposits are missing. Several histories could leave these same exposed surfaces.")],
  // Photobook plate 12.03.
  "zenodo-22958645": [plate("12.03", "An Open Address", "The basin sets the extent of this view. Phase 12 leaves the successor, its material form and any criterion of attainment open.")],
};
