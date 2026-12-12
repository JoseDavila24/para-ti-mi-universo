"""Para ti, mi universo — una pequeña página hecha con cariño para Alondra."""

import os

from flask import Flask, render_template

app = Flask(__name__)


@app.route("/")
def index():
    return render_template(
        "index.html",
        nombre="Alondra",
        mensaje="Eres una gran mujer, te mando ánimos para tu día de hoy",
        cancion="audio/cancion.mp3",
        # Segundo en el que empieza la canción (el coro). 0 = desde el principio.
        inicio_cancion=41,
    )


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    # host 0.0.0.0 permite abrirla desde el celular en la misma red Wi-Fi
    app.run(host="0.0.0.0", port=port, debug=True)
