import { useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";

import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";

pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

function App() {
  const [pdfFile, setPdfFile] = useState(null);
  const [pdfPreview, setPdfPreview] = useState(null);
  const [p12, setP12] = useState(null);
  const [password, setPassword] = useState("");

  const [numPages, setNumPages] = useState(0);
  const [firmaPosicion, setFirmaPosicion] = useState(null);
  const [modalFirma, setModalFirma] = useState(false);

  const [loading, setLoading] = useState(false);
  const [mensaje, setMensaje] = useState("");

  const anchoVistaPDF = 800;
  const anchoFirma = 300;
  const altoFirma = 80;

  const seleccionarPDF = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setPdfFile(file);
    setPdfPreview(file);
    setFirmaPosicion(null);
    setMensaje("");
  };

  const onDocumentLoadSuccess = ({ numPages }) => {
    setNumPages(numPages);
  };

  const manejarClickPDF = (e, pageNumber) => {
    const rect = e.currentTarget.getBoundingClientRect();

    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    setFirmaPosicion({
      x,
      y,
      page: pageNumber,
    });

    setMensaje(`Firma ubicada en la página ${pageNumber}.`);
  };

  const firmarPDF = async () => {
    try {
      setMensaje("");

      if (!pdfFile || !p12 || !password) {
        setMensaje("Debe seleccionar el PDF, el certificado P12 e ingresar la contraseña.");
        return;
      }

      if (!firmaPosicion?.page) {
        setMensaje("Debe ubicar la firma en el documento.");
        return;
      }

      setLoading(true);

      const formData = new FormData();
      formData.append("pdf", pdfFile);
      formData.append("p12", p12);
      formData.append("password", password);

      formData.append("x", firmaPosicion.x);
      formData.append("y", firmaPosicion.y);
      formData.append("page", firmaPosicion.page);
      formData.append("width", anchoFirma);
      formData.append("height", altoFirma);
      formData.append("viewWidth", anchoVistaPDF);

      const response = await fetch("https://firmaendfirma-dc56fc687c34.herokuapp.com/firmar-pdf", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || error.message || "Error al firmar.");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);

      const a = document.createElement("a");
      a.href = url;
      a.download = "documento-firmado.pdf";
      document.body.appendChild(a);
      a.click();
      a.remove();

      window.URL.revokeObjectURL(url);

      setMensaje("Documento firmado correctamente.");
    } catch (error) {
      setMensaje(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-400 p-10">
      <div className="max-w-5xl mx-auto bg-white rounded-2xl shadow-lg p-9">
        <h1 className="text-3xl font-bold text-slate-800">
          SISTEMA DE FIRMA DIGITAL DE DOCUMENTOS - PDF
        </h1>

        <p className="text-slate-500 mt-2">
          Sube el PDF, el certificado P12 y ubica visualmente el sello de firma.
        </p>

        <div className="grid md:grid-cols-3 gap-4 mt-6">
          <div>
            <label className="block text-sm font-semibold mb-2">
              Documento PDF
            </label>
            <input
              type="file"
              accept="application/pdf"
              onChange={seleccionarPDF}
              className="w-full border rounded-lg p-3"
            />
            {pdfFile && (
              <p className="text-xs text-slate-500 mt-1">{pdfFile.name}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2">
              Certificado P12 / PFX
            </label>
            <input
              type="file"
              accept=".p12,.pfx"
              onChange={(e) => setP12(e.target.files[0])}
              className="w-full border rounded-lg p-3"
            />
            {p12 && (
              <p className="text-xs text-slate-500 mt-1">{p12.name}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2">
              Contraseña P12
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Contraseña del certificado"
              className="w-full border rounded-lg p-3"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-3 mt-6">
          <button
            onClick={() => {
              if (!pdfPreview) {
                setMensaje("Primero debe seleccionar un PDF.");
                return;
              }
              setModalFirma(true);
            }}
            className="bg-slate-800 hover:bg-slate-900 text-white px-6 py-3 rounded-xl font-semibold"
          >
            Ubicar firma
          </button>

          <button
            onClick={firmarPDF}
            disabled={loading}
            className="bg-blue-600 hover:bg-blue-700 disabled:bg-slate-400 text-white px-6 py-3 rounded-xl font-semibold"
          >
            {loading ? "Firmando..." : "Firmar Documento"}
          </button>
        </div>

        {firmaPosicion && (
          <p className="mt-4 text-sm text-green-700">
            Firma ubicada en página {firmaPosicion.page}.
          </p>
        )}

        {mensaje && (
          <div className="mt-4 bg-slate-100 border rounded-lg p-4 text-sm">
            {mensaje}
          </div>
        )}
    <br />
         <p className="text-center text-sm text-slate-500 mt-2">Diseñado y desarrollado por Paúl Quevedo Avila</p>
      </div>

      {modalFirma && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-6xl max-h-[90vh] rounded-2xl shadow-xl overflow-hidden">
            <div className="flex justify-between items-center p-4 border-b">
              <div>
                <h2 className="text-xl font-bold text-slate-800">
                  Ubicar firma
                </h2>
                <p className="text-sm text-slate-500">
                  Haga clic en el lugar donde desea colocar el sello.
                </p>
              </div>

              <button
                onClick={() => setModalFirma(false)}
                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg"
              >
                Cerrar
              </button>
            </div>

            <div className="overflow-auto max-h-[75vh] bg-slate-200 p-6">
              <Document
                file={pdfPreview}
                onLoadSuccess={onDocumentLoadSuccess}
                onLoadError={(error) => {
                  console.error("Error al cargar PDF:", error);
                  setMensaje("No se pudo cargar el PDF.");
                }}
              >
                {Array.from(new Array(numPages), (_, index) => (
                  <div
                    key={index}
                    className="relative mb-8 border mx-auto bg-white cursor-pointer"
                    style={{ width: anchoVistaPDF }}
                    onClick={(e) => manejarClickPDF(e, index + 1)}
                  >
                    <Page pageNumber={index + 1} width={anchoVistaPDF} />

                    {firmaPosicion?.page === index + 1 && (
                      <div
                        className="absolute border-2 border-blue-600 bg-blue-100/40 pointer-events-none"
                        style={{
                          left: firmaPosicion.x,
                          top: firmaPosicion.y,
                          width: anchoFirma,
                          height: altoFirma,
                        }}
                      >
                        <div className="text-xs p-2 font-semibold text-blue-800">
                          FIRMA DIGITAL
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </Document>
            </div>

            <div className="p-4 border-t flex justify-end gap-3">
              <button
                onClick={() => setFirmaPosicion(null)}
                className="bg-slate-200 hover:bg-slate-300 text-slate-800 px-5 py-2 rounded-lg"
              >
                Limpiar ubicación
              </button>

              <button
                onClick={() => setModalFirma(false)}
                className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-lg"
              >
                Confirmar ubicación
              </button>
            </div>
            
          </div>
         
        </div>
      )}
    </div>
  );
}

export default App;