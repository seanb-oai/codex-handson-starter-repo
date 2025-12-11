import { useMemo, useState } from "react";

const API_BASE = import.meta.env.VITE_API_BASE?.replace(/\/$/, "") || "";

const dataUrlToBlob = (dataUrl) => {
  const [metadata, base64Data] = dataUrl.split(",");
  const mimeMatch = metadata.match(/data:(.*);base64/);
  const mime = mimeMatch?.[1] || "image/png";
  const bytes = Uint8Array.from(atob(base64Data), (char) => char.charCodeAt(0));
  return new Blob([bytes], { type: mime });
};

export default function App() {
  const [prompt, setPrompt] = useState("");
  const [size, setSize] = useState("1024x1024");
  const [generatedImage, setGeneratedImage] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [generateError, setGenerateError] = useState("");

  const [editPrompt, setEditPrompt] = useState("");
  const [editedImage, setEditedImage] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [editError, setEditError] = useState("");

  const hasSourceImage = useMemo(() => Boolean(generatedImage), [generatedImage]);

  const handleGenerate = async (event) => {
    event.preventDefault();
    setIsGenerating(true);
    setGenerateError("");
    setEditedImage("");

    try {
      const response = await fetch(`${API_BASE}/api/create-image`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, size }),
      });

      if (!response.ok) {
        const { detail } = await response.json();
        throw new Error(detail || "Failed to generate image");
      }

      const data = await response.json();
      setGeneratedImage(data.image);
    } catch (error) {
      setGenerateError(error.message || "Unexpected error occurred");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleEdit = async (event) => {
    event.preventDefault();
    if (!generatedImage) return;

    setIsEditing(true);
    setEditError("");

    try {
      const blob = dataUrlToBlob(generatedImage);
      const formData = new FormData();
      formData.append("prompt", editPrompt);
      formData.append("image", blob, "generated.png");

      const response = await fetch(`${API_BASE}/api/edit-image`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const { detail } = await response.json();
        throw new Error(detail || "Failed to edit image");
      }

      const data = await response.json();
      setEditedImage(data.image);
    } catch (error) {
      setEditError(error.message || "Unexpected error occurred");
    } finally {
      setIsEditing(false);
    }
  };

  return (
    <div className="app">
      <header>
        <h1>OpenAI Image Generator & Editor</h1>
        <p>
          Create an image from a prompt, then refine it with a follow-up instruction
          using the <code>gpt-image-1</code> model.
        </p>
      </header>

      <div className="grid">
        <section className="panel">
          <div className="panel-header">
            <div>
              <p className="eyebrow">Step 1</p>
              <h2>Generate an image</h2>
            </div>
            <select
              value={size}
              onChange={(event) => setSize(event.target.value)}
              aria-label="Image size"
            >
              <option value="1024x1024">1024 x 1024</option>
              <option value="1536x1024">1536 x 1024</option>
              <option value="1024x1536">1024 x 1536</option>
              <option value="auto">Auto</option>
            </select>
          </div>

          <form onSubmit={handleGenerate} className="stack">
            <label className="field">
              <span>Generation prompt</span>
              <textarea
                required
                value={prompt}
                onChange={(event) => setPrompt(event.target.value)}
                placeholder="A watercolor of mountains at sunrise"
                rows={4}
              />
            </label>

            <button type="submit" disabled={isGenerating}>
              {isGenerating ? "Generating..." : "Create image"}
            </button>

            {generateError && <p className="error">{generateError}</p>}
          </form>

          <div className="preview">
            {generatedImage ? (
              <img src={generatedImage} alt="Generated" />
            ) : (
              <p className="muted">Your generated image will appear here.</p>
            )}
          </div>
        </section>

        <section className="panel">
          <div className="panel-header">
            <div>
              <p className="eyebrow">Step 2</p>
              <h2>Edit the generated image</h2>
            </div>
            <div className="badge" aria-live="polite">
              {hasSourceImage ? "Ready to edit" : "Generate an image first"}
            </div>
          </div>

          <form onSubmit={handleEdit} className="stack">
            <label className="field">
              <span>Edit prompt</span>
              <textarea
                required
                value={editPrompt}
                onChange={(event) => setEditPrompt(event.target.value)}
                placeholder="Add a bright rainbow and soften the background"
                rows={4}
                disabled={!hasSourceImage}
              />
            </label>

            <button type="submit" disabled={!hasSourceImage || isEditing}>
              {isEditing ? "Editing..." : "Edit image"}
            </button>

            {editError && <p className="error">{editError}</p>}
          </form>

          <div className="preview">
            {editedImage ? (
              <img src={editedImage} alt="Edited" />
            ) : hasSourceImage ? (
              <p className="muted">Your edited image will appear here.</p>
            ) : (
              <p className="muted">Generate an image to enable editing.</p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
