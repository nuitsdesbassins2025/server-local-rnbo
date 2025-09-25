import { io } from "socket.io-client";
import { assignClientNumber } from "./db.js";
import { rnboEvent } from "./rnbo.js";
//import { TimeNow } from "@rnbo/js";

export function initSocket() {
    const socket = io("http://localhost:5000", { transports: ["websocket"] });

    socket.on("connect", () => {
        console.log("✅ Connecté au serveur Python");
    });



    // --- Drawing Game ---

    // --- Mapping des couleurs
    const colorMap = {
        "#FF0000": 1, // rouge
        "#00FF00": 2, // vert
        "#0000FF": 3, // bleu
        "#FFFF00": 4, // jaune
        //"#FF00FF": 5, // magenta
        "#00FFFF": 6, // cyan
        "#FF8000": 7, // orange
        "#8000FF": 8, // violet
        "#0080FF": 9, // bleu marine
        "#FF0080": 10, // rose
        "#008080": 11, // bleu canard
        "#FFFFFF": 12, // blanc
    };

    // --- Mapping des outils
    const toolMap = {
        pencil: 1,
        neon: 2,
        ball: 3,
        eraser: 4
    };

    ocket.on("client_action_trigger", (data) => {
        const { client_id, action, datas } = data;
        const clientNumber = assignClientNumber(client_id);

        // sécurité : settings peut être undefined
        const colorHex = datas.settings?.color || "#000000";
        const toolName = datas.settings?.tool || "unknown";

        const colorCode = colorMap[colorHex] || 0;
        const toolCode = toolToInt(toolName);

        // coords normalisés (0–127)
        let x = datas.x ?? 0;
        let y = datas.y ?? 0;

        // --- Gestion MIDI ---
        const midiChannel = clientNumber % 16; // canaux MIDI 0–15
        const noteNumber = 60 + clientNumber;  // C3 + clientNumber
        const velocity = 100;                  // vélocité fixe (peut être autre chose)

        if (action === "touch_start") {
            // 🎵 NOTE ON
            NoteOn(midiChannel, noteNumber, velocity);
        }

        if (action === "drawing") {
            // 🎛️ CC XY (coords trait)
            CCXY(midiChannel, x, y);
        }

        if (action === "touch_end") {
            // 🎵 NOTE OFF
            NoteOff(midiChannel, noteNumber, 0);

            // Réinitialise CC à 0
            CCXY(midiChannel, 0, 0);
        }

        // --- Pour debug / RNBO inport si besoin ---
        const payload = [1, clientNumber, colorCode, toolCode, x, y];
        console.log(`🎨 Payload joueur ${clientNumber} :`, payload);

        const inportName = "dessin_touch";
        rnboEvent(inportName, payload);
    });


    // --- Dodgeball Game ---
    socket.on("godot_event_transfer", (data) => {
        const { event_type, event_datas } = data;

        switch (event_type) {

            case "lost_control_endgame": {
                console.log("ENDGAME");
                rnboEvent("endgame", 1);
                break;
            }
            case "but": {
                console.log("⚽ But reçu :", event_datas);

                const { but_position, but_score } = event_datas;
                const payload = [1, but_position, but_score];
                console.log("⚽ But payload :", payload);

                rnboEvent("goal", payload);
                break;
            }

            case "black_grow": {
                const payload = [1, event_datas.objects_absorbed];
                console.log("BLACK HOLE GROW +1")
                rnboEvent("blackgrow", 1);
                break;
            }

            case "ball_collide": {
                const { ball1, collide_with, impact_force, position1, velocity1 } = event_datas;

                // Récupère la position globale (objet déjà {x, y})
                const coords = [position1.x, position1.y];

                console.log("💥 Collision balle payload :", event_datas);

                // Envoie les infos utiles à RNBO
                rnboEvent("ball", 1, ...coords, velocity1, impact_force);

                break;
            }

            case "ball_bounce": {
                const { position, velocity, with: collidedWith } = event_datas;

                const coords = position
                    .replace(/[()]/g, "")
                    .split(",")
                    .map(v => parseFloat(v.trim()));

                if (["wall", "back_wall"].includes(collidedWith)) {
                    console.log("➡️ Collision avec mur :", [1, ...coords, velocity]);
                    rnboEvent("wall", [1, ...coords, velocity]);

                } else if (collidedWith === "poteaux") {
                    console.log("➡️ Collision avec poteaux");
                    rnboEvent("poteaux", [1, ...coords, velocity]);

                } else if (/^\d{4}$/.test(collidedWith)) {
                    console.log("➡️ Collision avec joueur/ID :", [1, ...coords, velocity, Number(collidedWith)]);
                    rnboEvent("joueur", [1, ...coords, velocity, Number(collidedWith)]);

                } else if (collidedWith === "shield") {
                    console.log("➡️ Collision avec bouclier :", [1, ...coords, velocity]);
                    rnboEvent("shield", [1, ...coords, velocity]);

                } else {
                    console.warn("⚠️ Type de collision inconnu :", collidedWith);
                }

                break;
            }
            /*
                        default:
                            console.warn("⚠️ Événement inconnu :", event_type, event_datas);
                            break;
                        */
        }
    });

    function toolToInt(tool) {
        switch (tool) {
            case "brush": return 1;
            case "glitter": return 2;
            case "eraser": return 3;
            default: return 0;
        }
    }
}
