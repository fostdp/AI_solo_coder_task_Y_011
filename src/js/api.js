const API_BASE = '/api';

export async function fetchRecords() {
  try {
    const response = await fetch(`${API_BASE}/records`);
    return await response.json();
  } catch (error) {
    console.error('Failed to fetch records:', error);
    return [];
  }
}

export async function saveRecord(record) {
  try {
    const response = await fetch(`${API_BASE}/records`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(record)
    });
    return await response.json();
  } catch (error) {
    console.error('Failed to save record:', error);
    return { success: false, error: error.message };
  }
}

export async function deleteRecord(id) {
  try {
    const response = await fetch(`${API_BASE}/records/${id}`, {
      method: 'DELETE'
    });
    return await response.json();
  } catch (error) {
    console.error('Failed to delete record:', error);
    return { success: false };
  }
}

export async function getApiDocs() {
  try {
    const response = await fetch('/api-docs');
    return await response.json();
  } catch (error) {
    console.error('Failed to fetch API docs:', error);
    return null;
  }
}
