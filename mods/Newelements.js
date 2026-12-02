// Mein Sandboxels-Mod: Glitzer, Feuerwerkspulver, Leuchtschleim, Eiscreme

elements.glitter = {
    color: ["#ffd700", "#ff69b4", "#00e5ff", "#c0ff00", "#ffffff"],
    behavior: behaviors.POWDER,
    category: "powders",
    state: "solid",
    density: 1200,
    desc: "Buntes Glitzerpulver, das in der Sonne funkelt.",
};

elements.firework_powder = {
    color: ["#8b0000", "#b22222", "#ff4500"],
    behavior: behaviors.POWDER,
    category: "powders",
    state: "solid",
    density: 1400,
    temp: 20,
    tempHigh: 120,
    stateHigh: ["explosion", "glitter", "glitter", "fire"],
    burn: 80,
    burnTime: 5,
    burnInto: ["explosion", "glitter"],
    fireColor: ["#ffd700", "#ff69b4", "#00e5ff"],
    desc: "Explodiert bei Hitze und verteilt Glitzer.",
};

elements.glow_slime = {
    color: ["#39ff14", "#7cfc00", "#adff2f"],
    behavior: [
        "XX|XX|XX",
        "XX|XX|XX",
        "M2|M1|M2",
    ],
    category: "liquids",
    state: "liquid",
    density: 1100,
    viscosity: 5000,
    temp: 20,
    tempHigh: 150,
    stateHigh: "steam",
    tempLow: -10,
    stateLow: "glitter",
    desc: "Dickflüssiger, leuchtend grüner Schleim.",
};

elements.ice_cream = {
    color: ["#fff1c9", "#ffd1dc", "#e8f7ff"],
    behavior: behaviors.STURDYPOWDER,
    category: "food",
    state: "solid",
    density: 700,
    temp: -5,
    tempHigh: 15,
    stateHigh: ["water", "sugar"],
    tempLow: -50,
    stateLow: "ice",
    desc: "Schmilzt bei Wärme zu Wasser und Zucker.",
};

// Reaktion: Glitzer + Wasser färbt das Wasser nicht, aber Schleim + Feuer wird zu Dampf
elements.glow_slime.reactions = {
    "fire": { elem1: "steam", elem2: "fire", chance: 0.3 },
};
