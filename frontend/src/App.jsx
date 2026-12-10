import Navbar from "./components/Navbar";
import Hero from "./sections/Hero";
import About from "./sections/About";
import Work from "./sections/Work";
import Skills from "./sections/Skills";

function App() {
  return (
    <>
      <Navbar />

      <main>
        <Hero />
        <About />
        <Work />
        <Skills />
      </main>
    </>
  );
}

export default App;
