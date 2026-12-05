import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import ScreenOne from "../src/component/ScreenOne";
import ScreenTwo from "../src/component/ScreenTwo";
import Organizador from "../src/component/Organizador";
import "../src/style/screenone.css";
import "../src/style/screentwo.css";

function App() {
  const [showScreenTwo, setShowScreenTwo] = useState(false);
  // Panel de los novios: se entra agregando /#organizar a la dirección.
  const [hash, setHash] = useState(window.location.hash);

  useEffect(() => {
    const actualizar = () => setHash(window.location.hash);
    window.addEventListener("hashchange", actualizar);
    return () => window.removeEventListener("hashchange", actualizar);
  }, []);

  if (hash === "#organizar") return <Organizador />;

  return (
    <div className="App">
      <AnimatePresence mode="wait">
        {!showScreenTwo ? (
          <motion.div
            key="ScreenOne"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1 }}
          >
            {/* ScreenOne recibe una función para pasar a la siguiente pantalla */}
            <ScreenOne onEnter={() => setShowScreenTwo(true)} />
          </motion.div>
        ) : (
          <motion.div
            key="ScreenTwo"
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -50 }}
            transition={{ duration: 1 }}
          >
            <ScreenTwo />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
