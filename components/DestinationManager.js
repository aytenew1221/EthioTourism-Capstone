"use client";

import { useCallback, useEffect, useState } from "react";

const EMPTY = {
  id: "",
  organizationId: "",
  name: "",
  region: "",
  group: "historical",
  category: "Historical",
  locality: "",
  zone: "",
  latitude: "",
  longitude: "",
  destinationType: "",
  admissionPriceETB: "",
  serviceFeeETB: "",
  image: "",
  description: "",
  descriptionAm: "",
  publicationStatus: "draft",
  isMonastery: false,
};

const PAGE_SIZE = 20;

function makeSlug(value) {
  const slug = value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return slug || `destination-${Date.now().toString(36)}`;
}

async function read(response) {
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message = Array.isArray(data.message)
      ? data.message.join(", ")
      : data.message || data.error || "Request failed. Please try again.";

    throw new Error(message);
  }

  return data;
}

function formatPrice(value) {
  if (value === null || value === undefined || value === "") {
    return "Not set";
  }

  return `ETB ${Number(value).toLocaleString("en-ET")}`;
}

export default function DestinationManager({
  role,
  organizations = [],
  organizationId = "",
  canManage = false,
  canPublish = false,
}) {
  const isOrganizationAdmin = role === "organization_admin";
  const isAssignedOrganizationManager =
    role === "destination_manager" || role === "tourism_manager";
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(false);
  const [idManuallyEdited, setIdManuallyEdited] = useState(false);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [removingId, setRemovingId] = useState("");

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const load = useCallback(async (
    requestedPage = page,
    requestedSearch = appliedSearch,
  ) => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        page: String(requestedPage),
        pageSize: String(PAGE_SIZE),
      });

      if (requestedSearch.trim()) {
        params.set("search", requestedSearch.trim());
      }

      const data = await read(
        await fetch(`/api/destinations?${params.toString()}`, {
          cache: "no-store",
        }),
      );

      setItems(data.destinations || []);
      setTotal(Number(data.total || 0));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [page, appliedSearch]);

  useEffect(() => {
    load(page, appliedSearch);
  }, [load, page, appliedSearch]);

  function change(e) {
    const { name, value, type, checked } = e.target;

    if (name === "name") {
      setForm((old) => ({
        ...old,
        name: value,
        id: !editing && !idManuallyEdited
          ? makeSlug(value)
          : old.id,
      }));
      return;
    }

    if (name === "id") {
      setIdManuallyEdited(true);
    }

    setForm((old) => ({
      ...old,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  function resetForm() {
    setForm(EMPTY);
    setEditing(false);
    setIdManuallyEdited(false);
    setError("");
    setNotice("");
  }

  function edit(item) {
    setEditing(true);
    setIdManuallyEdited(true);

    setForm({
      id: item.id || "",
      organizationId: item.organizationId || "",
      name: item.name || "",
      region: item.region || "",
      group: item.group || "historical",
      category: item.category || "Historical",
      locality: item.locality || "",
      zone: item.zone || "",
      latitude: Array.isArray(item.coordinates) ? String(item.coordinates[0] ?? "") : "",
      longitude: Array.isArray(item.coordinates) ? String(item.coordinates[1] ?? "") : "",
      destinationType: item.destinationType || "",
      admissionPriceETB: item.admissionPriceETB ?? item.price ?? item.data?.price ?? "",
      serviceFeeETB: item.serviceFeeETB ?? "",
      image: item.image || "",
      description: item.description || "",
      descriptionAm: item.descriptionAm || "",
      publicationStatus: item.publicationStatus || "draft",
      isMonastery: Boolean(item.isMonastery),
    });

    setError("");
    setNotice("");

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function submit(e) {
    e.preventDefault();

    setBusy(true);
    setError("");
    setNotice("");

    const admissionPrice = form.admissionPriceETB === ""
      ? null
      : Number(form.admissionPriceETB);

    const serviceFee = form.serviceFeeETB === ""
      ? null
      : Number(form.serviceFeeETB);

    if (
      admissionPrice !== null &&
      (!Number.isFinite(admissionPrice) || admissionPrice < 0)
    ) {
      setError("Enter a valid admission price, or leave it empty.");
      setBusy(false);
      return;
    }

    if (
      serviceFee !== null &&
      (!Number.isFinite(serviceFee) || serviceFee < 0)
    ) {
      setError("Enter a valid service fee, or leave it empty.");
      setBusy(false);
      return;
    }

    const latitudeText = String(form.latitude ?? "").trim();
    const longitudeText = String(form.longitude ?? "").trim();

    if ((latitudeText === "") !== (longitudeText === "")) {
      setError("Enter both latitude and longitude, or leave both empty.");
      setBusy(false);
      return;
    }

    const latitude = latitudeText === "" ? null : Number(latitudeText);
    const longitude = longitudeText === "" ? null : Number(longitudeText);

    if (
      latitude !== null &&
      (!Number.isFinite(latitude) || latitude < -90 || latitude > 90)
    ) {
      setError("Latitude must be a number between -90 and 90.");
      setBusy(false);
      return;
    }

    if (
      longitude !== null &&
      (!Number.isFinite(longitude) || longitude < -180 || longitude > 180)
    ) {
      setError("Longitude must be a number between -180 and 180.");
      setBusy(false);
      return;
    }

    if (isOrganizationAdmin && !form.organizationId) {
      setError("Select one of your organizations before saving.");
      setBusy(false);
      return;
    }

    const { latitude: _latitude, longitude: _longitude, ...formFields } = form;

    const payload = {
      ...formFields,
      organizationId: isAssignedOrganizationManager
        ? organizationId || null
        : form.organizationId || null,
      id: form.id.trim(),
      name: form.name.trim(),
      region: form.region.trim(),
      group: form.group.trim(),
      category: form.category.trim(),
      locality: form.locality.trim() || null,
      zone: form.zone.trim() || null,
      destinationType: form.destinationType.trim() || null,
      admissionPriceETB: admissionPrice,
      serviceFeeETB: serviceFee,
      image: form.image.trim() || null,
      description: form.description.trim(),
      descriptionAm: form.descriptionAm.trim() || null,
      isMonastery: Boolean(form.isMonastery),
      coordinates: latitude === null ? undefined : [latitude, longitude],
    };

    if (!canPublish) {
      delete payload.publicationStatus;
    }

    try {
      const response = await fetch("/api/destinations", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      await read(response);

      setNotice(
        editing
          ? "Destination updated successfully."
          : "Destination created successfully.",
      );

      setForm(EMPTY);
      setEditing(false);
      setIdManuallyEdited(false);

      if (page !== 1) {
        setPage(1);
      } else {
        await load(1, appliedSearch);
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(item) {
    if (
      !window.confirm(
        `Archive destination "${item.name}"? It will no longer appear in public destination listings.`,
      )
    ) {
      return;
    }

    setRemovingId(item.id);
    setError("");
    setNotice("");

    try {
      await read(
        await fetch(
          `/api/destinations?id=${encodeURIComponent(item.id)}`,
          { method: "DELETE" },
        ),
      );

      setNotice("Destination archived successfully.");

      if (items.length === 1 && page > 1) {
        setPage((current) => current - 1);
      } else {
        await load(page, appliedSearch);
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setRemovingId("");
    }
  }

  function applySearch(e) {
    e.preventDefault();
    setPage(1);
    setAppliedSearch(search.trim());
  }

  return (
    <section className="form-stack">
      {error && (
        <p className="error-message" role="alert">
          {error}
        </p>
      )}

      {notice && (
        <p className="success-message" role="status">
          {notice}
        </p>
      )}

      {canManage && (
      <form className="form-stack" onSubmit={submit}>
        <h2>{editing ? "Edit destination" : "Add a new destination"}</h2>

        <p>
          Enter the destination information below. Fields marked with * are
          required.
        </p>

        <fieldset className="form-stack">
          <legend><strong>1. Basic information</strong></legend>

          {isOrganizationAdmin && (
            <label>
              Organization *
              <select
                name="organizationId"
                required
                value={form.organizationId}
                onChange={change}
                disabled={busy || organizations.length === 0}
              >
                <option value="">Select your organization</option>
                {organizations.map((organization) => (
                  <option key={organization.id} value={organization.id}>
                    {organization.name}
                  </option>
                ))}
              </select>
              {organizations.length === 0 && (
                <small>No owned organizations are available for assignment.</small>
              )}
            </label>
          )}

          {isAssignedOrganizationManager && (
            <p>
              <small>
                This destination will be assigned to your organization's
                records. Organization assignment is controlled by your account.
              </small>
            </p>
          )}

          <label>
            Destination name *
            <input
              name="name"
              required
              maxLength={180}
              value={form.name}
              onChange={change}
              disabled={busy}
              placeholder="e.g. Lalibela Rock-Hewn Churches"
            />
          </label>

          <label>
            Unique destination ID *
            <input
              name="id"
              required
              maxLength={120}
              pattern="[a-z0-9-]+"
              value={form.id}
              onChange={change}
              disabled={editing || busy}
              placeholder="Automatically generated from the name"
            />
          </label>

          <p>
            <small>
              The ID is generated from the destination name. You can adjust it
              before saving. It cannot be changed when editing an existing
              destination.
            </small>
          </p>

          <label>
            Category *
            <input
              name="category"
              required
              maxLength={100}
              value={form.category}
              onChange={change}
              disabled={busy}
              placeholder="Historical, Natural, Cultural..."
            />
          </label>

          <label>
            Group *
            <input
              name="group"
              required
              maxLength={100}
              value={form.group}
              onChange={change}
              disabled={busy}
              placeholder="historical, natural, cultural..."
            />
          </label>

          <label>
            Destination type
            <input
              name="destinationType"
              maxLength={100}
              value={form.destinationType}
              onChange={change}
              disabled={busy}
              placeholder="Church, museum, national park..."
            />
          </label>

          <label>
            Description *
            <textarea
              name="description"
              required
              minLength={10}
              maxLength={5000}
              rows={5}
              value={form.description}
              onChange={change}
              disabled={busy}
              placeholder="Describe the destination, its history and attractions..."
            />
          </label>

          <label>
            Description in Amharic
            <textarea
              name="descriptionAm"
              maxLength={5000}
              rows={4}
              value={form.descriptionAm}
              onChange={change}
              disabled={busy}
              placeholder="Optional Amharic description"
            />
          </label>

          <label>
            <input
              type="checkbox"
              name="isMonastery"
              checked={form.isMonastery}
              onChange={change}
              disabled={busy}
            />
            {" "}This destination is a monastery
          </label>
        </fieldset>

        <fieldset className="form-stack">
          <legend><strong>2. Location information</strong></legend>

          <label>
            Region *
            <input
              name="region"
              required
              maxLength={100}
              value={form.region}
              onChange={change}
              disabled={busy}
              placeholder="e.g. Amhara, Oromia, Tigray"
            />
          </label>

          <label>
            Locality / town
            <input
              name="locality"
              maxLength={150}
              value={form.locality}
              onChange={change}
              disabled={busy}
              placeholder="Town or locality"
            />
          </label>

          <label>
            Zone
            <input
              name="zone"
              maxLength={150}
              value={form.zone}
              onChange={change}
              disabled={busy}
              placeholder="Administrative zone"
            />
          </label>

          <label>
            Latitude
            <input
              name="latitude"
              type="number"
              min="-90"
              max="90"
              step="any"
              value={form.latitude}
              onChange={change}
              disabled={busy}
              placeholder="e.g. 9.123456"
            />
          </label>

          <label>
            Longitude
            <input
              name="longitude"
              type="number"
              min="-180"
              max="180"
              step="any"
              value={form.longitude}
              onChange={change}
              disabled={busy}
              placeholder="e.g. 38.123456"
            />
          </label>
        </fieldset>

        <fieldset className="form-stack">
          <legend><strong>3. Pricing information</strong></legend>

          <label>
            Admission price (ETB)
            <input
              name="admissionPriceETB"
              type="number"
              min="0"
              step="0.01"
              value={form.admissionPriceETB}
              onChange={change}
              disabled={busy}
              placeholder="Leave empty if not applicable"
            />
          </label>

          <label>
            Service fee (ETB)
            <input
              name="serviceFeeETB"
              type="number"
              min="0"
              step="0.01"
              value={form.serviceFeeETB}
              onChange={change}
              disabled={busy}
              placeholder="Optional"
            />
          </label>

          <p>
            <small>
              Leave a price empty when it has not been set. Enter 0 for a free
              admission or service.
            </small>
          </p>
        </fieldset>

        <fieldset className="form-stack">
          <legend><strong>4. Destination image</strong></legend>

          <label>
            Image path or URL
            <input
              name="image"
              maxLength={500}
              value={form.image}
              onChange={change}
              disabled={busy}
              placeholder="/images/lalibela.jpg"
            />
          </label>

          <p>
            <small>
              Use an existing image path or a publicly accessible image URL.
              Image uploading is not included because the current destination
              API does not provide an upload endpoint.
            </small>
          </p>
        </fieldset>

        {canPublish && (
        <fieldset className="form-stack">
          <legend><strong>5. Publishing</strong></legend>

          <label>
            Publication status
            <select
              name="publicationStatus"
              value={form.publicationStatus}
              onChange={change}
              disabled={busy}
            >
              <option value="draft">Draft - not publicly visible</option>
              <option value="published">Published - publicly visible</option>
            </select>
          </label>

          <p>
            <small>
              Only publish a destination when its information is ready for
              visitors.
            </small>
          </p>
        </fieldset>
        )}

        <div className="button-row">
          <button className="button" disabled={busy}>
            {busy
              ? "Saving..."
              : editing
                ? "Save changes"
                : "Add destination"}
          </button>

          <button
            type="button"
            className="button button-secondary"
            disabled={busy}
            onClick={resetForm}
          >
            {editing ? "Cancel editing" : "Clear form"}
          </button>
        </div>
      </form>
      )}

      <hr />

      <h2>Saved destinations</h2>

      <form className="button-row" onSubmit={applySearch}>
        <label>
          Search destinations
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by destination name or description"
          />
        </label>

        <button
          type="submit"
          className="button button-secondary"
          disabled={loading}
        >
          Search
        </button>

        <button
          type="button"
          className="button button-secondary"
          disabled={loading && !appliedSearch}
          onClick={() => {
            setSearch("");
            setAppliedSearch("");
            setPage(1);
          }}
        >
          Clear search
        </button>
      </form>

      {!canManage && (
        <p>
          You have read-only access to destination records. Editing and
          archiving are not available with your current permissions.
        </p>
      )}

      <p role="status">
        {loading
          ? "Loading destinations..."
          : `${total.toLocaleString("en-ET")} destination(s) found`}
      </p>

      {loading ? (
        <p>Loading destination records...</p>
      ) : items.length === 0 ? (
        <p>
          {appliedSearch
            ? "No destinations match your search."
            : "No database destinations found."}
        </p>
      ) : (
        <>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Region</th>
                  <th>Category</th>
                  <th>Admission price</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.name}</strong>
                      <br />
                      <small>{item.id}</small>
                    </td>

                    <td>{item.region}</td>
                    <td>{item.category}</td>
                    <td>{formatPrice(item.admissionPriceETB ?? item.price ?? item.data?.price)}</td>

                    <td>
                      {item.publicationStatus || "draft"}
                      {item.archivedAt ? " (archived)" : ""}
                    </td>

                    <td>
                      {canManage && (
                      <div className="button-row">
                        <button
                          type="button"
                          className="button button-secondary"
                          onClick={() => edit(item)}
                          disabled={Boolean(removingId)}
                        >
                          Edit
                        </button>

                        {!item.archivedAt && (
                          <button
                            type="button"
                            className="button button-secondary"
                            onClick={() => remove(item)}
                            disabled={Boolean(removingId)}
                          >
                            {removingId === item.id
                              ? "Archiving..."
                              : "Archive"}
                          </button>
                        )}
                      </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="button-row">
            <button
              type="button"
              className="button button-secondary"
              disabled={page <= 1 || loading}
              onClick={() => setPage((current) => current - 1)}
            >
              Previous
            </button>

            <span>
              Page {page} of {totalPages}
            </span>

            <button
              type="button"
              className="button button-secondary"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((current) => current + 1)}
            >
              Next
            </button>
          </div>
        </>
      )}
    </section>
  );
}


