import { DEFAULT_REGEN_DATA, DYNAMIC_PA_VALUES } from "../data/constants.js";

export const buildRegenCommand = (data) => {
  const dob = data.dobRandom ? "" : data.dobInput.split("-").reverse().join("/");
  const nation = data.nationRandom ? "" : data.nation;
  const skin = data.skinToneRandom ? "" : data.skinTone;
  const pa = data.paMode === "dynamic" ? data.pa_dynamic : data.pa_custom;
  return `"DETAILED_FUTURE_REGEN" "${data.firstName}" "${data.commonName}" "${data.lastName}" "${dob}" "${nation}" "${data.favTeam}" "${data.ethnicity}" "${skin}" "${data.hairColour}" "${data.height}" "${data.weight}" "${data.foot}" "${data.position}" "" "${data.birthCity}" "${data.ca}" "${pa}" "${data.clubId}" "${data.gender}"`;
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

    if (tokens[0] !== "DETAILED_FUTURE_REGEN" || tokens.length < 19) continue;

    const rawDob = tokens[4] || "";
    let dobInput = DEFAULT_REGEN_DATA.dobInput;
    let dobRandom = true;
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(rawDob)) {
      const [dd, mm, yyyy] = rawDob.split("/");
      dobInput = `${yyyy}-${mm}-${dd}`;
      dobRandom = false;
    }

    const rawNation = tokens[5] || "";
    const rawSkin = tokens[8] || "";
    const rawPa = tokens[17] || "-10";
    const isDynamicPa = DYNAMIC_PA_VALUES.includes(rawPa);

    const data = {
      ...DEFAULT_REGEN_DATA,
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
      hairColour: tokens[9] || "",
      height: tokens[10] || "",
      weight: tokens[11] || "",
      foot: tokens[12] || "",
      position: tokens[13] || "",
      birthCity: tokens[15] || "",
      ca: tokens[16] || "",
      paMode: isDynamicPa ? "dynamic" : "custom",
      pa_dynamic: isDynamicPa ? rawPa : DEFAULT_REGEN_DATA.pa_dynamic,
      pa_custom: isDynamicPa ? DEFAULT_REGEN_DATA.pa_custom : rawPa,
      clubId: tokens[18] || "",
      gender: tokens[19] || "MALE"
    };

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