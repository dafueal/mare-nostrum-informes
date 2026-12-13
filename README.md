# Clínica Equina Mare Nostrum · Informes

Aplicación web (PWA) para dictar por voz y generar informes de visita veterinaria.

- Dictado por campos: di el nombre del campo y su valor («Paciente, José Gómez»).
- Modo guiado campo a campo.
- Vista previa e impresión del informe.
- Informes guardados en el propio navegador.

## Desarrollo

```bash
npm install
npm run dev
```

## Pruebas y compilación

```bash
npm test
npm run build
```

## Publicación

Cada push a `main` compila la app y la publica en GitHub Pages mediante
`.github/workflows/deploy.yml`.

URL: https://dafueal.github.io/mare-nostrum-informes/
