# Para ti, mi universo 💌

Una pequeña página web (mobile-first) hecha con cariño para Alondra.

- Sobre cerrado con "Ábreme 💌" que se abre con animación
- Música de fondo en loop con botón para pausar/reanudar
- Mensaje con efecto máquina de escribir
- Cielo con estrellas, constelaciones, estrellas fugaces y corazones flotantes
- Jardín de flores que crecen desde abajo, florecen y sueltan luciérnagas
- Explosión de corazones al tocar la pantalla
- Botón "Toca aquí si necesitas un abrazo" con lluvia de corazones

## Agregar la canción

Coloca el archivo de audio en:

```
static/audio/cancion.mp3
```

## Ejecutar en local

```bash
python3 -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

Abre `http://localhost:5000`. Para verla en el celular (misma red Wi-Fi), usa la IP
de tu computadora, por ejemplo `http://192.168.1.10:5000`.

## Producción

```bash
gunicorn app:app
```

Funciona tal cual en Render, Railway o PythonAnywhere.
