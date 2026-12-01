// Water Powder mod for Sandboxels
elements.water_powder = {
    color: ["#bfe6ff", "#a6d8f7", "#d6f0ff"],
    behavior: behaviors.POWDER,
    category: "powders",
    state: "solid",
    density: 1500,
    reactions: {
        // elem1 = what the powder turns into
        "water": { elem1: "water" },
        "salt_water": { elem1: "water" },
        "sugar_water": { elem1: "water" },
        "dirty_water": { elem1: "water" }
    }
};
