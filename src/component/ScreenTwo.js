import React, { useEffect, useState } from "react";
import Slider from "react-slick";
import Novio from "../img/yaqueline-franco.jpg";
import config from "../config";
import Confirmacion from "./Confirmacion";
import {
  IconoBrindis,
  IconoIglesia,
  IconoPausa,
  IconoPlay,
  IconoRegalo,
  IconoVestimenta,
} from "./Iconos";

import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import "../style/screentwo.css";

function ScreenTwo() {
  const [timeLeft, setTimeLeft] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });
  const [isBancoOpen, setIsBancoOpen] = useState(false);

  useEffect(() => {
    const eventDate = new Date(config.fechaISO).getTime();

    const interval = setInterval(() => {
      const now = new Date().getTime();
      const distance = eventDate - now;

      if (distance < 0) {
        clearInterval(interval);
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 });
        return;
      }

      const days = Math.floor(distance / (1000 * 60 * 60 * 24));
      const hours = Math.floor(
        (distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)
      );
      const minutes = Math.floor(
        (distance % (1000 * 60 * 60)) / (1000 * 60)
      );
      const seconds = Math.floor((distance % (1000 * 60)) / 1000);

      setTimeLeft({ days, hours, minutes, seconds });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // Actualizar la barra de progreso del audio
  useEffect(() => {
    const audioPlayer = document.getElementById("audioPlayer");
    
    const updateProgress = () => {
      if (audioPlayer && audioPlayer.duration) {
        const percent = (audioPlayer.currentTime / audioPlayer.duration) * 100;
        const progressFill = document.getElementById("progressFill");
        if (progressFill) {
          progressFill.style.width = percent + "%";
        }
      }
    };

    // La canción arranca en el segundo indicado en config, también al repetirla.
    const irAlInicio = () => {
      audioPlayer.currentTime = config.inicioCancion;
      updateProgress();
    };

    if (audioPlayer) {
      audioPlayer.addEventListener("timeupdate", updateProgress);
      audioPlayer.addEventListener("loadedmetadata", irAlInicio);
      audioPlayer.addEventListener("ended", irAlInicio);
      if (audioPlayer.readyState >= 1) irAlInicio();

      return () => {
        audioPlayer.removeEventListener("timeupdate", updateProgress);
        audioPlayer.removeEventListener("loadedmetadata", irAlInicio);
        audioPlayer.removeEventListener("ended", irAlInicio);
      };
    }
  }, []);

  const settings = {
    dots: true,
    infinite: config.fotos.length > 1,
    autoplay: true,
    autoplaySpeed: 2500,
    speed: 700,
    slidesToShow: 1,
    slidesToScroll: 1,
    arrows: false,
    pauseOnHover: true,
  };

  return (
    <div className="app-container w-100">
      <header className="header w-100">
        <h3 className="sl">¡NOS CASAMOS!</h3>
        <img src={Novio} className="novios img-fluid" alt={config.novios} />
        <h3 className="sl">{config.novios.toUpperCase()}</h3>
        <h4 className="fechafiesta">- {config.fechaCorta} -</h4>
      </header>

      {/* Sección de Música */}
      <div className="cancion-preferida w-100">
        <h3 className="cancion-titulo">NUESTRA CANCIÓN PREFERIDA</h3>
        <div className="music-player">
          <audio id="audioPlayer" preload="metadata">
            <source 
              src={`${encodeURI(config.cancion)}#t=${config.inicioCancion}`}
              type="audio/mpeg"
            />
            Tu navegador no soporta audio HTML5.
          </audio>
          <div className="player-controls">
            <button 
              className="btn-player btn-play" 
              onClick={() => {
                const audio = document.getElementById('audioPlayer');
                // Si todavía no pasó el segundo de inicio, arrancar desde ahí.
                if (audio.currentTime < config.inicioCancion) {
                  audio.currentTime = config.inicioCancion;
                }
                audio.play();
              }}
              aria-label="Reproducir"
            >
              <IconoPlay />
            </button>
            <button 
              className="btn-player btn-pause" 
              onClick={() => document.getElementById('audioPlayer').pause()}
              aria-label="Pausar"
            >
              <IconoPausa />
            </button>
          </div>
          <div className="progress-bar" onClick={(e) => {
            const audio = document.getElementById('audioPlayer');
            if (audio && audio.duration) {
              const rect = e.currentTarget.getBoundingClientRect();
              const percent = (e.clientX - rect.left) / rect.width;
              audio.currentTime = percent * audio.duration;
            }
          }}>
            <div className="progress-fill" id="progressFill"></div>
          </div>
        </div>
      </div>

      <div className="w-100 px-3 px-md-5">
        <p className="texto frase">
          {config.frase}
        </p>

        <div className="cuenta-regresiva">
          <p className="fecha-grande">{config.fechaLarga.toUpperCase()}</p>
          <h3>Faltan tan solo</h3>
          <div className="tiempo">
            <div className="bloque">
              <p className="numero">{timeLeft.days}</p>
              <span className="etiqueta">Días</span>
            </div>
            <div className="bloque">
              <p className="numero">{timeLeft.hours}</p>
              <span className="etiqueta">Horas</span>
            </div>
            <div className="bloque">
              <p className="numero">{timeLeft.minutes}</p>
              <span className="etiqueta">Minutos</span>
            </div>
            <div className="bloque">
              <p className="numero">{timeLeft.seconds}</p>
              <span className="etiqueta">Segundos</span>
            </div>
          </div>
        </div>

        {/* Ceremonia, recepción, dress code y tarjeta */}
        <div className="itinerario">
          <div className="row w-100 g-4 justify-content-center">
            {[
              { ...config.ceremonia, titulo: "CEREMONIA", Icono: IconoIglesia },
              { ...config.recepcion, titulo: "RECEPCIÓN", Icono: IconoBrindis },
            ].map((e) => (
              <div className="col-lg-3 col-sm-6 col-12" key={e.titulo}>
                <div className="evento">
                  <e.Icono />
                  <h4 className="itinerariotext">{e.titulo}</h4>
                  <h5 className="itinerariohora">{e.hora}</h5>
                  <h5 className="itinerariop">{e.lugar}</h5>
                  <h5 className="itinerariop">{e.direccion}</h5>
                  <a
                    href={e.mapa}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-ubicacion"
                    aria-label={`Ver Ubicación: ${e.lugar}`}
                  >
                    Ver Ubicación
                  </a>
                </div>
              </div>
            ))}
            <div className="col-lg-3 col-sm-6 col-12">
              <div className="evento">
                <IconoVestimenta />
                <h4 className="itinerariotext">DRESS CODE</h4>
                <h5 className="itinerariohora">{config.dressCode.toUpperCase()}</h5>
              </div>
            </div>
            <div className="col-lg-3 col-sm-6 col-12">
              <div className="evento">
                <IconoRegalo />
                <h4 className="itinerariotext">REGALO</h4>
                <p className="itinerariop detalle-tarjeta">{config.textoTarjeta}</p>
                <h5 className="itinerariohora">{config.valorTarjeta}</h5>
                <button
                  type="button"
                  className="btn btn-ubicacion"
                  onClick={() => setIsBancoOpen(true)}
                >
                  Datos bancarios
                </button>
              </div>
            </div>
          </div>
        </div>

        <Confirmacion />

        {/* Carrusel */}
        {config.fotos.length > 0 && (
          <div className="carrusel">
            <p className="texto">¡NUESTRA HISTORIA!</p>
            <div className="carrusel-wrapper">
              <Slider {...settings}>
                {config.fotos.map((foto, i) => (
                  <div key={foto}>
                    <img src={foto} alt={`Nuestra historia ${i + 1}`} className="carrusel-img img-fluid" />
                  </div>
                ))}
              </Slider>
            </div>
          </div>
        )}
      </div>

      {isBancoOpen && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Datos bancarios"
          onClick={() => setIsBancoOpen(false)}
        >
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title">Datos bancarios</h3>
            <div className="modal-body">
              {config.banco ? (
                <>
                  <p><strong>CVU:</strong> {config.banco.cbu}</p>
                  <p><strong>Alias:</strong> {config.banco.alias}</p>
                  <p><strong>Nombre de la cuenta:</strong> {config.banco.titular}</p>
                </>
              ) : (
                <p>Muy pronto vas a encontrar acá los datos para transferir.</p>
              )}
            </div>
            <button
              className="btn btn-light btn-lg btn-modal-close"
              onClick={() => setIsBancoOpen(false)}
            >
              Cerrar
            </button>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="footer w-100">
        <p className="footer-text">
          <a 
            href="https://wa.me/5493813670162" 
            target="_blank" 
            rel="noopener noreferrer"
            className="footer-link"
          >
            Desarrollo web Agostina Jimenez
          </a>
        </p>
        <p className="footer-text mt-2">
          <a href="#organizar" className="footer-link">Acceso novios</a>
        </p>
      </footer>
    </div>
  );
}

export default ScreenTwo;
