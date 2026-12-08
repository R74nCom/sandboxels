/*
 * better_Nuclear_stuffs.js
 * Initial foundation for the Sandboxels nuclear systems expansion.
 *
 * Temperature values in Sandboxels are Celsius internally. The public
 * design thresholds are specified in Fahrenheit and converted below.
 *
 * This file intentionally extends existing elements instead of replacing
 * the base uranium/control-rod implementations.
 */
(function () {
    "use strict";

    const BN_FAHRENHEIT_TO_CELSIUS = function (fahrenheit) {
        return (fahrenheit - 32) * 5 / 9;
    };

    const BN_UNSTABLE_TEMP = BN_FAHRENHEIT_TO_CELSIUS(650);
    const BN_FAILURE_TEMP = BN_FAHRENHEIT_TO_CELSIUS(1000);

    // Initial tuning values. These are simulation-only rates, not real
    // reactor engineering values.
    const BN_OVERDRIVE_HEAT_PER_TICK = 0.12;
    const BN_COOLER_RATE = 0.8;

    // Keep a reference to the existing uranium tick so other mods and
    // Sandboxels' original behavior continue to run.
    if (elements.uranium) {
        const previousUraniumTick = elements.uranium.tick;

        elements.uranium.tick = function (pixel) {
            if (previousUraniumTick) {
                previousUraniumTick(pixel);
            }

            // The original tick may have transformed or deleted this pixel.
            if (!pixel || pixel.del || pixelMap[pixel.x]?.[pixel.y] !== pixel) {
                return;
            }

            pixel._bnOverdrive = pixel.temp >= BN_UNSTABLE_TEMP;

            // Overdrive adds a small extra thermal load. This is deliberately
            // kept separate from the existing electricity implementation
            // until its generator/output path is fully mapped.
            if (pixel._bnOverdrive && !pixel._bnFailed) {
                pixel.temp += BN_OVERDRIVE_HEAT_PER_TICK;
            }

            // Mark the failure boundary for the next implementation pass.
            // No weapon-scale blast behavior is implemented here.
            if (pixel.temp >= BN_FAILURE_TEMP) {
                pixel._bnFailed = true;
            }
        };
    }

    // Electrically powered cooler. Sandboxels' electrical system marks
    // conducting pixels with a charge value while they are energized.
    // The cooler only removes heat on ticks when it is charged.
    elements.nuclear_cooler = {
        color: ["#8fcbd8", "#6da9bc", "#b4e2e9"],
        behavior: behaviors.WALL,
        category: "machines",
        state: "solid",
        density: 2500,
        conduct: 1,
        insulate: false,
        desc: "An electrically powered cooler. It only cools while energized.",
        tick: function (pixel) {
            if (!pixel.charge) {
                return;
            }

            for (let i = 0; i < adjacentCoords.length; i++) {
                const coord = adjacentCoords[i];
                const x = pixel.x + coord[0];
                const y = pixel.y + coord[1];

                if (isEmpty(x, y, true)) {
                    continue;
                }

                const target = pixelMap[x][y];
                if (!target || target === pixel || typeof target.temp !== "number") {
                    continue;
                }

                // Transfer a small amount of heat out of the adjacent pixel.
                // The cooler itself warms slightly, preserving heat exchange.
                const removed = Math.min(
                    BN_COOLER_RATE,
                    Math.max(0, target.temp - pixel.temp)
                );

                if (removed > 0) {
                    target.temp -= removed;
                    pixel.temp += removed * 0.15;
                }
            }
        }
    };

    // Expose thresholds for future balancing/debugging without changing
    // Sandboxels' global temperature conventions.
    window.betterNuclearStuffs = {
        unstableTemperatureC: BN_UNSTABLE_TEMP,
        failureTemperatureC: BN_FAILURE_TEMP,
        fahrenheitToCelsius: BN_FAHRENHEIT_TO_CELSIUS
    };
})();
