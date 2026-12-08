/*
 * better_Nuclear_stuffs.js
 * Expands Sandboxels' existing uranium and electricity behavior.
 *
 * Sandboxels stores temperatures in Celsius. The gameplay thresholds below
 * are configured in Fahrenheit and converted once for internal comparisons.
 *
 * This mod extends the existing uranium element. It does not replace the
 * vanilla control-rod behavior or create a parallel electricity simulation.
 */
(function () {
    "use strict";

    const BN_FAHRENHEIT_TO_CELSIUS = function (fahrenheit) {
        return (fahrenheit - 32) * 5 / 9;
    };

    const BN_UNSTABLE_TEMP = BN_FAHRENHEIT_TO_CELSIUS(650);
    const BN_FAILURE_TEMP = BN_FAHRENHEIT_TO_CELSIUS(1000);

    // These are game-balance values, not real-world reactor measurements.
    const BN_OVERDRIVE_HEAT_PER_TICK = 0.56;
    const BN_UNMET_DEMAND_HEAT_PER_UNIT = 0.43;
    const BN_NORMAL_CHARGE = 1.2;
    const BN_OVERDRIVE_CHARGE = 5.1;
    const BN_NORMAL_OUTPUT_ATTEMPTS = 1;
    const BN_OVERDRIVE_OUTPUT_ATTEMPTS = 3;
    const BN_ZIRCONIUM_OUTPUT_MULTIPLIER = 1.6;
    const BN_NORMAL_SUPPLY_UNITS = 1;
    const BN_OVERDRIVE_SUPPLY_UNITS = 1.75;
    const BN_DEMAND_SCAN_INTERVAL = 12;

    const BN_COOLER_RATE = 0.8;
    const BN_COOLER_HEAT_RETENTION = 0.15;
    const BN_WATER_TRANSFER_RATE = 0.004;
    const BN_WATER_TRANSFER_MAX = 0.75;

    const BN_WATER_ELEMENTS = new Set([
        "water",
        "salt_water",
        "dirty_water",
        "pool_water",
        "water_ice",
        "ice",
        "reactor_water",
        "reactor_water_ice"
    ]);

    function bnPixelIsPresent(pixel) {
        return !!(
            pixel &&
            !pixel.del &&
            pixelMap[pixel.x] &&
            pixelMap[pixel.x][pixel.y] === pixel
        );
    }

    function bnExchangeHeatWithWater(pixel) {
        if (!Array.isArray(adjacentCoords)) return;

        let changedFuelTemperature = false;

        for (let i = 0; i < adjacentCoords.length; i++) {
            const coord = adjacentCoords[i];
            const x = pixel.x + coord[0];
            const y = pixel.y + coord[1];

            if (isEmpty(x, y, true)) continue;

            const target = pixelMap[x] && pixelMap[x][y];
            if (!target || !BN_WATER_ELEMENTS.has(target.element)) continue;
            if (typeof target.temp !== "number" || target.temp >= pixel.temp) continue;

            const difference = pixel.temp - target.temp;
            const transferred = Math.min(
                BN_WATER_TRANSFER_MAX,
                difference * BN_WATER_TRANSFER_RATE
            );

            if (transferred <= 0) continue;

            pixel.temp -= transferred;
            target.temp += transferred;
            changedFuelTemperature = true;

            if (typeof pixelTempCheck === "function") {
                pixelTempCheck(target);
            }
        }

        if (changedFuelTemperature && typeof pixelTempCheck === "function") {
            pixelTempCheck(pixel);
        }
    }

    function bnGetConnectedPowerStats(sourcePixel) {
        let network = [sourcePixel];

        // floodPixels is Sandboxels' own connected-pixel search. Limiting the
        // scan avoids expensive traversals across unusually large wire builds.
        if (typeof floodPixels === "function") {
            try {
                const found = floodPixels(
                    sourcePixel.x,
                    sourcePixel.y,
                    function (pixel) {
                        if (pixel === sourcePixel) return true;
                        const info = elements[pixel.element];
                        return !!(
                            info &&
                            typeof info.conduct === "number" &&
                            info.conduct > 0
                        );
                    },
                    512
                );

                if (Array.isArray(found) && found.length) {
                    network = found;
                }
            }
            catch (error) {
                // Fall back to the source pixel if a third-party mod has
                // replaced or modified the connected-pixel helper.
            }
        }

        let fuelSupply = 0;
        let powerDemand = 0;

        for (let i = 0; i < network.length; i++) {
            const connectedPixel = network[i];
            const info = elements[connectedPixel.element];
            if (!info) continue;

            if (connectedPixel.element === "uranium") {
                fuelSupply += connectedPixel.temp >= BN_UNSTABLE_TEMP
                    ? BN_OVERDRIVE_SUPPLY_UNITS
                    : BN_NORMAL_SUPPLY_UNITS;
            }

            if (typeof info.bnPowerDemand === "number") {
                powerDemand += info.bnPowerDemand;
            }
        }

        return {
            supply: fuelSupply,
            demand: powerDemand,
            deficit: Math.max(0, powerDemand - fuelSupply)
        };
    }

    function bnRefreshPowerDemand(pixel) {
        if (
            pixel._bnNextDemandScan === undefined ||
            pixelTicks >= pixel._bnNextDemandScan
        ) {
            const stats = bnGetConnectedPowerStats(pixel);
            pixel._bnPowerSupply = stats.supply;
            pixel._bnPowerDemand = stats.demand;
            pixel._bnPowerDeficit = stats.deficit;
            pixel._bnNextDemandScan =
                pixelTicks + BN_DEMAND_SCAN_INTERVAL +
                ((pixel.x + pixel.y) % 5);
        }

        return pixel._bnPowerDeficit || 0;
    }

    function bnHasAdjacentZirconiumAlloy(pixel) {
        if (!Array.isArray(adjacentCoords)) return false;

        for (let i = 0; i < adjacentCoords.length; i++) {
            const coord = adjacentCoords[i];
            const x = pixel.x + coord[0];
            const y = pixel.y + coord[1];
            if (isEmpty(x, y, true)) continue;

            const neighbor = pixelMap[x] && pixelMap[x][y];
            if (neighbor && neighbor.element === "zirconium_alloy") {
                return true;
            }
        }
        return false;
    }

    function bnGenerateElectricity(pixel, overdrive) {
        if (typeof chargePixel !== "function" || typeof doElectricity !== "function") {
            return;
        }

        // chargePixel uses the uranium element's existing conductivity, so
        // electricity continues to obey Sandboxels' normal connection rules.
        if (!pixel.charge && !pixel.chargeCD) {
            const attempts = overdrive
                ? BN_OVERDRIVE_OUTPUT_ATTEMPTS
                : BN_NORMAL_OUTPUT_ATTEMPTS;
            const zirconiumBoost = bnHasAdjacentZirconiumAlloy(pixel)
                ? BN_ZIRCONIUM_OUTPUT_MULTIPLIER
                : 1;
            const chargeAmount = (overdrive
                ? BN_OVERDRIVE_CHARGE
                : BN_NORMAL_CHARGE) * zirconiumBoost;

            for (let i = 0; i < attempts; i++) {
                chargePixel(pixel, chargeAmount);
                if (pixel.charge) break;
            }
        }

        // Uranium needs to advance the standard electricity propagation
        // function just like Sandboxels' other powered elements do.
        if (pixel.charge) {
            doElectricity(pixel);
        }
    }

    function bnTriggerReactorFailure(pixel) {
        if (pixel._bnFailureHandled) return;
        pixel._bnFailureHandled = true;

        let fuelCluster = [pixel];

        if (typeof floodPixels === "function") {
            try {
                const found = floodPixels(
                    pixel.x,
                    pixel.y,
                    function (candidate) {
                        return candidate.element === "uranium";
                    },
                    256
                );

                if (Array.isArray(found) && found.length) {
                    fuelCluster = found;
                }
            }
            catch (error) {
                // A single fuel pixel can still fail if a helper is unavailable.
            }
        }

        // One rupture effect per connected uranium cluster. Other fuel pixels
        // in that cluster can still become wreckage as they reach the threshold.
        const clusterAlreadyAnnounced = fuelCluster.some(function (fuelPixel) {
            return !!fuelPixel._bnFailureAnnounced;
        });

        for (let i = 0; i < fuelCluster.length; i++) {
            fuelCluster[i]._bnFailureAnnounced = true;
        }

        if (!clusterAlreadyAnnounced && typeof explodeAt === "function") {
            // This is a Sandboxels-only pixel effect, not a real-world blast model.
            explodeAt(pixel.x, pixel.y, 18, ["fire", "smoke", "steam"]);
        }

        const x = pixel.x;
        const y = pixel.y;

        // Keep the center as recognizable reactor wreckage after the effect.
        if (pixelMap[x] && pixelMap[x][y] === pixel) {
            changePixel(pixel, "nuclear_wreckage");
            const wreckage = pixelMap[x] && pixelMap[x][y];

            if (wreckage && typeof wreckage.temp === "number") {
                wreckage.temp = Math.max(wreckage.temp, BN_FAILURE_TEMP);
                if (typeof pixelTempCheck === "function") {
                    pixelTempCheck(wreckage);
                }
            }
        }
    }

    function bnInstallUraniumBehavior() {
        const uranium = elements.uranium;
        if (!uranium || uranium._bnNuclearStuffsInstalled) return;

        const previousUraniumTick = uranium.tick;

        uranium.tick = function (pixel) {
            if (previousUraniumTick) {
                // Preserve the original tick's element context for mods that
                // read definition properties through the this binding.
                previousUraniumTick.call(uranium, pixel);
            }

            // Existing fission/radiation code may have transformed this pixel.
            if (!bnPixelIsPresent(pixel) || pixel.element !== "uranium") return;

            const overdrive = pixel.temp >= BN_UNSTABLE_TEMP;
            pixel._bnOverdrive = overdrive;

            const demandDeficit = bnRefreshPowerDemand(pixel);

            if (overdrive) {
                pixel.temp += BN_OVERDRIVE_HEAT_PER_TICK;
            }

            if (demandDeficit > 0) {
                pixel.temp += demandDeficit * BN_UNMET_DEMAND_HEAT_PER_UNIT;
            }

            // Trigger failure as soon as the threshold is reached, before
            // passive cooling or a higher vanilla phase-change threshold runs.
            if (pixel.temp >= BN_FAILURE_TEMP) {
                pixel._bnFailed = true;
                bnTriggerReactorFailure(pixel);
                return;
            }

            if (typeof pixelTempCheck === "function") {
                pixelTempCheck(pixel);
            }

            if (!bnPixelIsPresent(pixel) || pixel.element !== "uranium") return;

            // Water around the existing fuel assembly acts as passive cooling.
            bnExchangeHeatWithWater(pixel);

            if (!bnPixelIsPresent(pixel) || pixel.element !== "uranium") return;

            // Higher-temperature fuel supplies longer/more frequent charge
            // pulses through the same electricity system used by other elements.
            bnGenerateElectricity(pixel, overdrive);
        };

        uranium._bnNuclearStuffsInstalled = true;
    }

    // Run after other enabled mods have had a chance to extend uranium.
    // This preserves the final tick implementation instead of overwriting an
    // earlier-loaded fission or radiation mod.
    if (typeof runAfterLoad === "function") {
        runAfterLoad(bnInstallUraniumBehavior);
    }
    else {
        bnInstallUraniumBehavior();
    }

    elements.nuclear_cooler = {
        color: ["#8fcbd8", "#6da9bc", "#b4e2e9"],
        behavior: behaviors.WALL,
        category: "machines",
        state: "solid",
        density: 2500,
        conduct: 1,
        insulate: false,
        bnPowerDemand: 1,
        desc: "An electrically powered cooler. It only cools while energized.",
        tick: function (pixel) {
            // Conduct power onward through the normal Sandboxels network.
            if (typeof doElectricity === "function") {
                doElectricity(pixel);
            }

            // No electricity means no active cooling.
            if (!pixel.charge) return;

            for (let i = 0; i < adjacentCoords.length; i++) {
                const coord = adjacentCoords[i];
                const x = pixel.x + coord[0];
                const y = pixel.y + coord[1];

                if (isEmpty(x, y, true)) continue;

                const target = pixelMap[x] && pixelMap[x][y];
                if (!target || target === pixel || typeof target.temp !== "number") {
                    continue;
                }

                const removed = Math.min(
                    BN_COOLER_RATE,
                    Math.max(0, target.temp - pixel.temp)
                );

                if (removed > 0) {
                    target.temp -= removed;
                    pixel.temp += removed * BN_COOLER_HEAT_RETENTION;

                    if (typeof pixelTempCheck === "function") {
                        pixelTempCheck(target);
                        pixelTempCheck(pixel);
                    }
                }
            }
        }
    };

    // Fictional high-conductivity reactor alloy. In this mod it acts as an
    // electrical bus material and boosts an adjacent uranium fuel pixel's
    // charge pulse to represent reduced transmission losses.
    elements.zirconium_alloy = {
        color: ["#b9b9a8", "#d0cbb8", "#999f9d", "#c5bda5"],
        behavior: behaviors.WALL,
        category: "solids",
        state: "solid",
        density: 6500,
        hardness: 0.72,
        conduct: 1,
        insulate: false,
        desc: "A conductive reactor alloy. When touching uranium, it boosts that fuel pixel's electrical output."
    };

    // A non-conductive, static remnant left by a failed fuel cluster.
    elements.nuclear_wreckage = {
        color: ["#565c50", "#6c7168", "#454a43"],
        behavior: behaviors.WALL,
        category: "machines",
        state: "solid",
        density: 7800,
        conduct: 0.05,
        insulate: false,
        tempHigh: 1200,
        stateHigh: "molten_steel",
        desc: "Ruined material left after a reactor failure."
    };

    window.betterNuclearStuffs = {
        unstableTemperatureC: BN_UNSTABLE_TEMP,
        failureTemperatureC: BN_FAILURE_TEMP,
        fahrenheitToCelsius: BN_FAHRENHEIT_TO_CELSIUS,
        version: "0.2.0"
    };
})();
