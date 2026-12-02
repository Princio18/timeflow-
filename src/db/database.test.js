import { deleteDB, openDB } from "idb";
import { describe, expect, it } from "vitest";
import { DB_NAME, getAlarms } from "./database";

describe("database alarms", () => {
  it("migrates legacy settings alarms into the v2 alarms store", async () => {
    await deleteDB(DB_NAME);

    const legacy = await openDB(DB_NAME, 1, {
      upgrade(db) {
        db.createObjectStore("settings");
      },
    });
    await legacy.put(
      "settings",
      [
        {
          id: "legacy-1",
          time: "6:05",
          title: "Ancien réveil",
          audio: "morning-bell.mp3",
          days: [1, 3],
        },
      ],
      "alarms",
    );
    legacy.close();

    const alarms = await getAlarms();
    expect(alarms).toHaveLength(1);
    expect(alarms[0]).toMatchObject({
      id: "legacy-1",
      time: "06:05",
      label: "Ancien réveil",
      melodyId: "morning-bell.mp3",
      repeatDays: [1, 3],
      enabled: true,
    });
  });
});
