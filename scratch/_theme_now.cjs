fetch('https://iconos-crm-backend-678007643078.southamerica-east1.run.app/api/public/catalog/09b665ef-8869-423f-8b3d-7e906f46617f')
  .then((r) => r.json())
  .then((d) => {
    const style = (d.data && d.data.style) || {};
    console.log(JSON.stringify({
      themeId: style.themeId,
      accent: style.accentColor,
      keys: Object.keys(style),
    }));
  })
  .catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
