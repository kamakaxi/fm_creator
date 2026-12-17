import { DEFAULT_REGEN_DATA, DYNAMIC_PA_VALUES } from "../data/constants.js";

const POSITIONS_POOL = [
  "GOALKEEPER",
  "DEFENDER_LEFT_SIDE",
  "DEFENDER_CENTRAL",
  "DEFENDER_RIGHT_SIDE",
  "MIDFIELDER_LEFT_SIDE",
  "MIDFIELDER_CENTRAL",
  "MIDFIELDER_RIGHT_SIDE",
  "ATTACKING_MIDFIELDER_LEFT_SIDE",
  "ATTACKING_MIDFIELDER_CENTRAL",
  "ATTACKING_MIDFIELDER_RIGHT_SIDE",
  "ATTACKER_CENTRAL"
];

const FIRST_NAMES_MALE = [
  "Liam", "Noah", "Lucas", "Mateo", "Leo", "Daan", "Sem", "Milan", "Finn", "Bram",
  "Hugo", "Enzo", "Thiago", "Oliver", "Jack", "Emil", "Luka", "Marco", "Nico", "Julian"
];

const FIRST_NAMES_FEMALE = [
  "Emma", "Julia", "Sophie", "Mila", "Nora", "Tess", "Sara", "Luna", "Eva", "Lotte",
  "Chloe", "Sofia", "Maya", "Elena", "Clara", "Freya", "Hannah", "Nina", "Lina", "Zoe"
];

const LAST_NAMES = [
  "de Vries", "van Dijk", "Bakker", "Jansen", "Visser", "Smit", "Meijer", "de Boer",
  "Silva", "Santos", "Moreira", "Garcia", "Lopez", "Rossi", "Bianchi", "Weber",
  "Keller", "Lindqvist", "Kowalski", "Novak", "Mercier", "Bennett", "Walker", "Reid"
];

const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

export const buildRegenCommand = (data) => {
  const dob = data.dobRandom ? "" : data.dobInput.split("-").reverse().join("/");
  const nation = data.nationRandom ? "" : data.nation;
  const gender = data.gender || "MALE";

  if (data.mode === "simple") {
    return `"FUTURE_REGEN" "${data.firstName}" "${data.commonName}" "${data.lastName}" "${dob}" "${nation}" "${data.favTeam}" "${gender}"`;
  }

  const skin = data.skinToneRandom ? "" : data.skinTone;
  const pa = data.paMode === "dynamic" ? data.pa_dynamic : data.pa_custom;
  const favNumber = data.favNumber || "";
  return `"DETAILED_FUTURE_REGEN" "${data.firstName}" "${data.commonName}" "${data.lastName}" "${dob}" "${nation}" "${data.favTeam}" "${data.ethnicity}" "${skin}" "${data.hairColour}" "${data.height}" "${data.weight}" "${data.foot}" "${data.position}" "${favNumber}" "${data.birthCity}" "${data.ca}" "${pa}" "${data.clubId}" "${gender}"`;
};

export const parseEdtRegens = (text) => {
  const lines = text.split(/\r?\n/);
  const imported = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;

    const tokens = [];
    const regex = /"([^"]*)"/g;
    let match;
    while ((match = regex.exec(line)) !== null) {
      tokens.push(match[1]);
    }

    const cmd = tokens[0];
    const isSimpleCmd = cmd === "FUTURE_REGEN" || cmd === "SI_FUTURE_REGEN";
    const isDetailedCmd = cmd === "DETAILED_FUTURE_REGEN" || cmd === "SI_DETAILED_FUTURE_REGEN";
    if (!isSimpleCmd && !isDetailedCmd) continue;

    const rawDob = tokens[4] || "";
    let dobInput = DEFAULT_REGEN_DATA.dobInput;
    let dobRandom = true;
    const dobMatch = rawDob.match(/^(\d{2})[/.](\d{2})[/.](\d{4})$/);
    if (dobMatch) {
      dobInput = `${dobMatch[3]}-${dobMatch[2]}-${dobMatch[1]}`;
      dobRandom = false;
    }

    const rawNation = tokens[5] || "";
    let data;

    if (isSimpleCmd && tokens.length >= 7) {
      data = {
        ...DEFAULT_REGEN_DATA,
        mode: "simple",
        firstName: tokens[1] || "",
        commonName: tokens[2] || "",
        lastName: tokens[3] || "",
        dobInput,
        dobRandom,
        nation: rawNation || DEFAULT_REGEN_DATA.nation,
        nationRandom: !rawNation,
        favTeam: tokens[6] || "",
        gender: tokens[7] || "MALE"
      };
    } else if (isDetailedCmd && tokens.length >= 19) {
      const rawSkin = tokens[8] || "";
      const rawPa = tokens[17] || "-10";
      const isDynamicPa = DYNAMIC_PA_VALUES.includes(rawPa);

      data = {
        ...DEFAULT_REGEN_DATA,
        mode: "detailed",
        firstName: tokens[1] || "",
        commonName: tokens[2] || "",
        lastName: tokens[3] || "",
        dobInput,
        dobRandom,
        nation: rawNation || DEFAULT_REGEN_DATA.nation,
        nationRandom: !rawNation,
        favTeam: tokens[6] || "",
        ethnicity: tokens[7] || "",
        skinTone: rawSkin || DEFAULT_REGEN_DATA.skinTone,
        skinToneRandom: !rawSkin,
        hairColour: tokens[9] === "7" ? "" : tokens[9] || "",
        height: tokens[10] || "",
        weight: tokens[11] || "",
        foot: tokens[12] || "",
        position: tokens[13] || "",
        favNumber: tokens[14] || "",
        birthCity: tokens[15] || "",
        ca: tokens[16] || "",
        paMode: isDynamicPa ? "dynamic" : "custom",
        pa_dynamic: isDynamicPa ? rawPa : DEFAULT_REGEN_DATA.pa_dynamic,
        pa_custom: isDynamicPa ? DEFAULT_REGEN_DATA.pa_custom : rawPa,
        clubId: tokens[18] || "",
        gender: tokens[19] || "MALE"
      };
    } else {
      continue;
    }

    const displayName =
      `${data.firstName} ${data.lastName}`.trim() ||
      data.commonName.trim() ||
      `Imported #${imported.length + 1}`;

    imported.push({
      id: `${Date.now()}_${imported.length}_${Math.random().toString(36).slice(2, 6)}`,
      displayName,
      data,
      command: buildRegenCommand(data),
      faceUrl: null,
      faceCloudflareUrl: null
    });
  }

  return imported;
};

export const generateIntakeClass = ({
  count = 6,
  clubId = "",
  nation = "784",
  nationRandom = false,
  gender = "MALE",
  minCa = 65,
  maxCa = 95,
  paDynamic = "-9"
}) => {
  const safeCount = Math.min(Math.max(parseInt(count, 10) || 6, 1), 15);
  const lowCa = Math.min(minCa, maxCa);
  const highCa = Math.max(minCa, maxCa);
  const firstPool = gender === "FEMALE" ? FIRST_NAMES_FEMALE : FIRST_NAMES_MALE;

  const items = [];
  for (let i = 0; i < safeCount; i++) {
    const firstName = pick(firstPool);
    const lastName = pick(LAST_NAMES);
    const position = i === 0 ? "GOALKEEPER" : POSITIONS_POOL[(i % (POSITIONS_POOL.length - 1)) + 1];
    const birthYear = randInt(2010, 2011);
    const birthMonth = String(randInt(1, 12)).padStart(2, "0");
    const birthDay = String(randInt(1, 28)).padStart(2, "0");

    const data = {
      ...DEFAULT_REGEN_DATA,
      mode: "detailed",
      firstName,
      lastName,
      commonName: "",
      dobInput: `${birthYear}-${birthMonth}-${birthDay}`,
      dobRandom: false,
      nation,
      nationRandom,
      birthCity: "",
      ethnicity: "",
      skinToneRandom: true,
      hairColour: "",
      height: String(position === "GOALKEEPER" ? randInt(182, 195) : randInt(168, 189)),
      weight: String(randInt(60, 82)),
      foot: String(randInt(0, 4)),
      position,
      favNumber: "",
      ca: String(randInt(lowCa, highCa)),
      paMode: "dynamic",
      pa_dynamic: paDynamic,
      clubId,
      favTeam: clubId,
      gender
    };

    items.push({
      id: `${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`,
      displayName: `${firstName} ${lastName}`,
      data,
      command: buildRegenCommand(data),
      faceUrl: null,
      faceCloudflareUrl: null
    });
  }

  return items;
};

export const formatPositionShort = (pos) => {
  const map = {
    GOALKEEPER: "GK",
    DEFENDER_LEFT_SIDE: "DL",
    DEFENDER_CENTRAL: "DC",
    DEFENDER_RIGHT_SIDE: "DR",
    MIDFIELDER_LEFT_SIDE: "ML",
    MIDFIELDER_CENTRAL: "MC",
    MIDFIELDER_RIGHT_SIDE: "MR",
    ATTACKING_MIDFIELDER_LEFT_SIDE: "AML",
    ATTACKING_MIDFIELDER_CENTRAL: "AMC",
    ATTACKING_MIDFIELDER_RIGHT_SIDE: "AMR",
    ATTACKER_CENTRAL: "ST"
  };
  return map[pos] || "Random";
};