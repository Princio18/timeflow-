const MELODY_MODULES = import.meta.glob("../assets/melodies/*.{mp3,wav,ogg,m4a}", {
  eager: true,
  query: "?url",
  import: "default",
});

const MELODY_URLS = new Map(
  Object.entries(MELODY_MODULES).map(([path, url]) => [fileNameFromPath(path), url]),
);

function fileNameFromPath(path) {
  return path.split("/").pop() ?? path;
}

export function humanizeMelodyId(id) {
  const withoutExtension = id.replace(/\.[^.]+$/, "");
  const words = withoutExtension.replace(/[-_]+/g, " ").trim();
  if (!words) return id;
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function melodyKey(id) {
  return id.replace(/\.[^.]+$/, "");
}

export function getMelodyCatalog(t) {
  return Object.entries(MELODY_MODULES)
    .map(([path, url]) => {
      const id = fileNameFromPath(path);
      const key = `alarms.melodies.${melodyKey(id)}`;
      const translated = t(key);
      return {
        id,
        name: translated === key ? humanizeMelodyId(id) : translated,
        url,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function findMelody(id, t) {
  if (!id) return null;
  return getMelodyCatalog(t).find((melody) => melody.id === id) ?? null;
}

export function getMelodyUrl(id) {
  if (!id) return null;
  return MELODY_URLS.get(id) ?? null;
}
