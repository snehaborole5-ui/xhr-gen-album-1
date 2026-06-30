const cl = console.log;

const loader = document.getElementById('loader'); 
const albumCardsContainer = document.getElementById('albumCardsContainer');
const albumForm = document.getElementById('albumForm');
const titleControl = document.getElementById('title');
const userIdControl = document.getElementById('userId');
const addBtn = document.getElementById('addBtn');
const updateBtn = document.getElementById('updateBtn');

const BASE_URL = `https://promise-crud-sneha-b21-default-rtdb.asia-southeast1.firebasedatabase.app`;
const ALBUM_URL = `${BASE_URL}/albums.json`;

let albumsArr = [];
let updateId = null;

function snackbar(msg, icon) {
    Swal.fire({
        title: msg,
        icon: icon || 'success',
        showConfirmButton: true,      
        confirmButtonText: 'OK',       
        confirmButtonColor: '#ff416c'  
    });
}

function initTooltips() {
    if (window.$ && typeof $.fn.tooltip === 'function') {
        $('[data-toggle="tooltip"]').tooltip('dispose'); 
        $('[data-toggle="tooltip"]').tooltip({ boundary: 'window' }); 
    }
}

function makeapicall(methodName, api_url, body = null, successcb, errorcb) {
    if (loader) loader.style.display = 'flex'; 
    
    let xhr = new XMLHttpRequest();
    xhr.open(methodName, api_url);
    xhr.send(body ? JSON.stringify(body) : null);
    
    xhr.onload = function () {
        if (xhr.status >= 200 && xhr.status <= 299) {
            let res = JSON.parse(xhr.response);
            if (methodName == 'GET') {
                successcb(res);
            } else if (methodName == 'POST') {
                body.id = res.name;
                successcb(body);
            } else if (methodName == 'PUT' || methodName == 'PATCH') {
                successcb(res);
            } else {
                successcb();
            }
        } else {
            let err = JSON.parse(xhr.response);
            errorcb(err, 'error');
        }
        if (loader) loader.style.display = 'none'; 
    };

    xhr.onerror = function() {
        if (loader) loader.style.display = 'none'; 
        errorcb('Network Error!', 'error');
    };
}

function fetchAlbumsList() {
    makeapicall('GET', ALBUM_URL, null, generateCards, snackbar);
}

fetchAlbumsList();

function generateCards(dataObj, highlightId = null) {
    albumsArr = []; 
    
    if (dataObj) {
        let keys = Object.keys(dataObj);
        keys.forEach(key => {
            // पुश ऐवजी उनशिफ्ट (unshift) केल्यामुळे नवीन डेटा आधी येईल
            albumsArr.unshift({
                id: key,
                ...dataObj[key]
            });
        });
    }

    let result = ``;

    if (albumsArr.length === 0) {
        if (albumCardsContainer) albumCardsContainer.innerHTML = `<div class="col-12 text-center font-weight-bold my-4 text-secondary">No Albums Found!</div>`;
        return;
    }

    let totalLength = albumsArr.length;

    albumsArr.forEach((album, index) => {
        // उलट क्रमाने येणाऱ्या डेटासाठी अचूक कस्टमाइज्ड आयडी मॅनेजमेंट
        let customId = totalLength - index; 
        
        result += `<div class="col-md-4 mb-4" id="card-${album.id}">
                    <div class="card album-card h-100">
                        <div class="card-body d-flex flex-column p-4">
                            <div class="d-flex justify-content-between align-items-start mb-3">
                                <span class="badge badge-pill text-dark font-weight-bold px-3 py-2" style="background: #ffffff; border-radius: 8px;"># ${customId}</span>
                                <span class="badge text-white px-3 py-2" style="background: rgba(255, 255, 255, 0.2); border-radius: 8px;">User: ${album.userId}</span>
                            </div>
                            <h5 class="card-title text-white font-weight-bold card-title-text mb-4" data-toggle="tooltip" title="${album.title}">
                                ${album.title}
                            </h5>
                            <div class="mt-auto d-flex justify-content-between align-items-center pt-3" style="border-top: 1px solid rgba(255, 255, 255, 0.2);">
                                <button onclick="onEdit('${album.id}')" class="btn btn-sm btn-light text-primary font-weight-bold" style="border-radius: 8px; padding: 6px 20px;" data-toggle="tooltip" title="Edit This Album">
                                    <i class="fas fa-edit"></i> Edit
                                </button>
                                <button onclick="onRemove('${album.id}')" class="btn btn-sm btn-danger font-weight-bold" style="border-radius: 8px; padding: 6px 20px; background-color: #ff3344; border: none;" data-toggle="tooltip" title="Delete This Album">
                                    <i class="fas fa-trash-alt"></i> Remove
                                </button>
                            </div>
                        </div>
                    </div>
                </div>`;
    });

    if (albumCardsContainer) {
        albumCardsContainer.innerHTML = result;
    }
    
    initTooltips(); 

    if (highlightId) {
        setTimeout(() => {
            let cardElement = document.getElementById(`card-${highlightId}`);
            if (cardElement) {
                cardElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
                let targetInner = cardElement.querySelector('.album-card');
                if (targetInner) {
                    targetInner.classList.add('highlight');
                    setTimeout(() => { targetInner.classList.remove('highlight'); }, 4000);
                }
            }
        }, 300);
    }
}

function onAlbumSubmit(eve) {
    eve.preventDefault();
    let newAlbum = {
        title: titleControl.value.trim(),
        userId: userIdControl.value
    };

    makeapicall('POST', ALBUM_URL, newAlbum, AddCardonUI, snackbar);
}

function AddCardonUI(res) {
    albumForm.reset();
    snackbar(`The Album With Id ${res.id} Is Added Successfully !!`, 'success');
    
    makeapicall('GET', ALBUM_URL, null, (data) => {
        generateCards(data, res.id);
    }, snackbar);
}

function onEdit(id) {
    updateId = id;
    let editURL = `${BASE_URL}/albums/${updateId}.json`;
    makeapicall('GET', editURL, null, populateForm, snackbar);
}

function populateForm(resObj) {
    titleControl.value = resObj.title;
    userIdControl.value = resObj.userId;

    addBtn.classList.add('d-none');
    updateBtn.classList.remove('d-none');

    albumForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function onUpdateAlbum(eve) {
    if (eve) eve.preventDefault();

    let updateObj = {
        title: titleControl.value.trim(),
        userId: userIdControl.value,
        id: updateId
    };

    let updateURL = `${BASE_URL}/albums/${updateId}.json`;
    makeapicall('PUT', updateURL, updateObj, updateOnUI, snackbar);
}

function updateOnUI(res) {
    let targetId = updateId;
    updateId = null;

    albumForm.reset();
    addBtn.classList.remove('d-none');
    updateBtn.classList.add('d-none');

    snackbar(`The Album with Id ${res.id} is Updated Successfully!!`, 'success');
    makeapicall('GET', ALBUM_URL, null, (data) => generateCards(data, targetId), snackbar);
}

function onRemove(id) {
    Swal.fire({
        title: "Are you sure?",
        text: "You won't be able to revert this!",
        icon: "warning",
        showCancelButton: true,
        confirmButtonColor: '#ff416c',
        cancelButtonColor: '#d33',
        confirmButtonText: "Yes, delete it!"
    }).then((result) => {
        if (result.isConfirmed) {
            let removeURL = `${BASE_URL}/albums/${id}.json`;
            makeapicall('DELETE', removeURL, null, () => {
                snackbar(`The Album Item is Removed !!`, 'success');
                fetchAlbumsList();
            }, snackbar);
        }
    });
}

albumForm.addEventListener('submit', onAlbumSubmit);
updateBtn.addEventListener('click', onUpdateAlbum);