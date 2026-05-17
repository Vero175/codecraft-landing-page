/**
 * ==========================================================================
 * CodeCraft Bootcamp - Sistema de Interactividad y Persistencia Integrado (E3.2 y E3.3)
 * ==========================================================================
 * Autor: Estudiante de Ingeniería de Sistemas / Programación (UPTC)
 * Descripción: Script unificado que controla la persistencia y validación
 * de formularios, junto con el ciclo de vida de los 4 componentes interactivos.
 * Todo el código está protegido y aislado bajo patrones modulares IIFE.
 * ==========================================================================
 */

// ==========================================================================
// MODULO 1: Persistencia, Validación y Conversión del Formulario (E3.2)
// ==========================================================================
(() => {
    document.addEventListener('DOMContentLoaded', () => {
        const form = document.getElementById('lp-form-codecraft');
        const formContainer = document.getElementById('cc-form-container');
        const interactiveArea = document.getElementById('form-interactive-area');
        const feedbackMsg = document.getElementById('form-feedback');
        const submitBtn = document.getElementById('submit-btn');

        // Validar que los elementos existan en el DOM antes de inicializar
        if (!form || !interactiveArea) return;

        const inputs = {
            username: document.getElementById('username'),
            email: document.getElementById('email'),
            phone: document.getElementById('phone')
        };

        const STORAGE_NAMESPACE = 'lp_codecraft_form_draft';
        const CONVERTED_NAMESPACE = 'lp_codecraft_user_converted';
        const FORMSPREE_URL = 'https://formspree.io/f/mnqeazev'; // Endpoint de Formspree

        // Expresiones regulares para validaciones robustas
        const REGEX_PATTERNS = {
            username: /^[a-zA-ZÀ-ÿ\s]{6,50}$/, // Mínimo 6 caracteres, solo letras y espacios
            email: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/, // Formato email estándar
            phone: /^3[0-9]{9}$/ // Celulares colombianos: inician con 3 y tienen 10 dígitos
        };

        const ERROR_MESSAGES = {
            username: 'Escribe tu nombre y apellido (mínimo 6 caracteres, solo letras).',
            email: 'Ingresa un correo electrónico personal o corporativo válido.',
            phone: 'Escribe un celular colombiano de 10 dígitos que empiece con 3.'
        };

        // Verificar si el usuario ya se convirtió anteriormente para renderizar descarga directa
        function checkConversionStatus() {
            const isConverted = localStorage.getItem(CONVERTED_NAMESPACE);
            if (isConverted === 'true') {
                renderConversionSuccessState();
            }
        }

        function renderConversionSuccessState() {
            interactiveArea.innerHTML = `
                <div style="text-align: center; animation: fadeIn 0.5s ease-in-out;">
                    <div style="font-size: 3rem; margin-bottom: 1rem;">🎉</div>
                    <h3 style="color: var(--cc-sys-color-success); font-size: 1.6rem; margin-bottom: 0.5rem;">¡Aplicación Completada!</h3>
                    <p style="color: var(--cc-sys-text-muted); font-size: 0.95rem; margin-bottom: 2rem;">
                        Ya hemos recibido tus datos. Tu cupo y beneficio de beca han sido reservados exitosamente en nuestro sistema de la UPTC.
                    </p>
                    
                    <a href="https://raw.githubusercontent.com/mdn/content/main/files/en-us/web/javascript/index.md" 
                       download="Temario_Bootcamp_CodeCraft.pdf" 
                       target="_blank"
                       class="cc-btn-submit" 
                       style="text-align: center; display: block; text-decoration: none; margin-bottom: 1rem; line-height: 1.5;">
                        📥 Descargar Temario Oficial (PDF)
                    </a>
                    
                    <button id="reset-form-state" style="background: transparent; border: none; color: var(--cc-sys-color-accent); cursor: pointer; font-size: 0.85rem; text-decoration: underline; margin-top: 1rem;">
                        Volver a llenar con otros datos (Modo Pruebas)
                    </button>
                </div>
            `;

            document.getElementById('reset-form-state').addEventListener('click', () => {
                localStorage.removeItem(CONVERTED_NAMESPACE);
                localStorage.removeItem(STORAGE_NAMESPACE);
                window.location.reload();
            });
        }

        // Autoguardado en LocalStorage
        function saveDraftToStorage() {
            const draftData = {
                username: inputs.username.value,
                email: inputs.email.value,
                phone: inputs.phone.value,
                updatedAt: new Date().getTime()
            };
            localStorage.setItem(STORAGE_NAMESPACE, JSON.stringify(draftData));
        }

        function loadDraftFromStorage() {
            const savedData = localStorage.getItem(STORAGE_NAMESPACE);
            if (savedData) {
                try {
                    const draft = JSON.parse(savedData);
                    inputs.username.value = draft.username || '';
                    inputs.email.value = draft.email || '';
                    inputs.phone.value = draft.phone || '';

                    // Validar campos recuperados de forma inmediata
                    Object.keys(inputs).forEach(field => {
                        if (inputs[field].value) {
                            validateField(field, inputs[field]);
                        }
                    });
                } catch (error) {
                    console.error("Error cargando el borrador del localStorage", error);
                }
            }
        }

        function validateField(fieldName, inputElement) {
            const value = inputElement.value.trim();
            const parentGroup = document.getElementById(`group-${fieldName}`);
            const errorSpan = document.getElementById(`error-${fieldName}`);
            const isValid = REGEX_PATTERNS[fieldName].test(value);

            if (value === "") {
                parentGroup.classList.remove('success', 'error');
                errorSpan.textContent = '';
                return false;
            }

            if (isValid) {
                parentGroup.classList.add('success');
                parentGroup.classList.remove('error');
                errorSpan.textContent = '';
                return true;
            } else {
                parentGroup.classList.add('error');
                parentGroup.classList.remove('success');
                errorSpan.textContent = ERROR_MESSAGES[fieldName];
                return false;
            }
        }

        function isFormValid() {
            let valid = true;
            Object.keys(inputs).forEach(field => {
                const isFieldValid = validateField(field, inputs[field]);
                if (!isFieldValid) valid = false;
            });
            return valid;
        }

        // Envío asíncrono con política de reintentos exponenciales
        async function handleFormSubmit(event) {
            event.preventDefault();

            feedbackMsg.classList.add('hidden');
            feedbackMsg.classList.remove('success', 'error');

            if (!isFormValid()) {
                showFeedback('Por favor, corrige los campos en rojo antes de enviar.', 'error');
                return;
            }

            submitBtn.disabled = true;
            submitBtn.querySelector('span').textContent = 'Procesando aplicación...';

            const payload = {
                nombre: inputs.username.value.trim(),
                email: inputs.email.value.trim(),
                telefono: inputs.phone.value.trim(),
                origen: 'UPTC Electiva Landing Page',
                fecha: new Date().toISOString()
            };

            const sendWithRetries = async (url, data, retries = 3, delay = 1000) => {
                for (let i = 0; i < retries; i++) {
                    try {
                        const response = await fetch(url, {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json',
                                'Accept': 'application/json'
                            },
                            body: JSON.stringify(data)
                        });

                        if (response.ok) return true;
                        throw new Error(`Servidor respondió con código ${response.status}`);
                    } catch (error) {
                        if (i === retries - 1) throw error;
                        await new Promise(resolve => setTimeout(resolve, delay));
                        delay *= 2; // Backoff exponencial
                    }
                }
            };

            try {
                await sendWithRetries(FORMSPREE_URL, payload);

                localStorage.setItem(CONVERTED_NAMESPACE, 'true');
                localStorage.removeItem(STORAGE_NAMESPACE); // Limpiar borrador temporal al convertir
                showFeedback('¡Registro exitoso! Descargando temario...', 'success');

                setTimeout(() => {
                    renderConversionSuccessState();
                }, 1500);

            } catch (error) {
                console.error('Error de red al procesar envío:', error);
                showFeedback('Error al enviar la aplicación debido a problemas de conexión. Por favor, vuelve a intentarlo en un momento.', 'error');
                submitBtn.disabled = false;
                submitBtn.querySelector('span').textContent = 'Enviar Aplicación y Descargar';
            }
        }

        function showFeedback(message, type) {
            feedbackMsg.textContent = message;
            feedbackMsg.className = `cc-feedback-message ${type}`;
            feedbackMsg.classList.remove('hidden');
        }

        // Inicializar eventos de entrada para autoguardado en vivo
        Object.keys(inputs).forEach(field => {
            inputs[field].addEventListener('input', () => {
                saveDraftToStorage();
                validateField(field, inputs[field]);
            });
        });

        // Ejecutar flujos iniciales
        checkConversionStatus();
        loadDraftFromStorage();

        form.addEventListener('submit', handleFormSubmit);
    });
})();

// ==========================================================================
// MODULO 2: [SNIPPET 1] - Acordeón de Preguntas Frecuentes (FAQ)
// ==========================================================================
(() => {
    document.addEventListener('DOMContentLoaded', () => {
        const triggers = document.querySelectorAll('.cc-cmp-faq-trigger');

        triggers.forEach(trigger => {
            trigger.addEventListener('click', function() {
                const currentItem = this.parentElement;
                const currentContent = currentItem.querySelector('.cc-cmp-faq-content');
                const isActive = currentItem.classList.contains('active');

                // Cerrar todos los demás items (Comportamiento de acordeón único)
                document.querySelectorAll('.cc-cmp-faq-item').forEach(item => {
                    item.classList.remove('active');
                    const content = item.querySelector('.cc-cmp-faq-content');
                    if (content) {
                        content.style.maxHeight = null;
                        content.style.opacity = '0';
                    }
                });

                // Si no estaba activo, abrirlo calculando su scrollHeight dinámico
                if (!isActive) {
                    currentItem.classList.add('active');
                    currentContent.style.maxHeight = currentContent.scrollHeight + "px";
                    currentContent.style.opacity = "1";
                }
            });
        });
    });
})();

// ==========================================================================
// MODULO 3: [SNIPPET 2] - Contador Regresivo de Urgencia (Timer)
// ==========================================================================
(() => {
    document.addEventListener('DOMContentLoaded', () => {
        // Fijar fecha límite: 48 horas en el futuro a partir de la primera carga
        const targetDate = new Date();
        targetDate.setHours(targetDate.getHours() + 48);

        const nodes = {
            days: document.getElementById('cc-timer-days'),
            hours: document.getElementById('cc-timer-hours'),
            minutes: document.getElementById('cc-timer-minutes'),
            seconds: document.getElementById('cc-timer-seconds'),
            container: document.querySelector('.cc-cmp-timer-container')
        };

        if (!nodes.days || !nodes.hours || !nodes.minutes || !nodes.seconds) return;

        function updateTimer() {
            const now = new Date().getTime();
            const distance = targetDate.getTime() - now;

            if (distance < 0) {
                clearInterval(intervalId);
                nodes.container.innerHTML = `
                    <div style="font-family: var(--cc-sys-font-mono); color: var(--cc-sys-color-error); font-weight: bold; font-size: 0.95rem;">
                        ⚠️ ADMISIONES CERRADAS PARA LA BECA ACTUAL
                    </div>
                `;
                return;
            }

            // Desglose de unidades de tiempo
            const days = Math.floor(distance / (1000 * 60 * 60 * 24));
            const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
            const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((distance % (1000 * 60)) / 1000);

            // Renderizar con ceros adaptados a la izquierda
            nodes.days.textContent = String(days).padStart(2, '0');
            nodes.hours.textContent = String(hours).padStart(2, '0');
            nodes.minutes.textContent = String(minutes).padStart(2, '0');
            nodes.seconds.textContent = String(seconds).padStart(2, '0');
        }

        updateTimer(); // Disparar renderizado inmediato
        const intervalId = setInterval(updateTimer, 1000);
    });
})();

// ==========================================================================
// MODULO 4: [SNIPPET 3] - Carrusel de Testimonios Autoreproducible (Slider)
// ==========================================================================
(() => {
    document.addEventListener('DOMContentLoaded', () => {
        const track = document.getElementById('cc-slider-track');
        const items = document.querySelectorAll('.cc-cmp-slider-item');
        const dotsContainer = document.getElementById('cc-slider-dots');

        if (!track || items.length === 0 || !dotsContainer) return;

        const slideCount = items.length;
        let currentIndex = 0;
        let autoPlayInterval;

        // Construir dots dinámicos correspondientes al número de slides
        items.forEach((_, index) => {
            const dot = document.createElement('div');
            dot.className = `cc-cmp-slider-dot ${index === 0 ? 'active' : ''}`;
            dot.dataset.index = index;
            dotsContainer.appendChild(dot);
        });

        const dots = document.querySelectorAll('.cc-cmp-slider-dot');

        function updateSlide(index) {
            currentIndex = index;
            // Desplazar horizontalmente usando porcentajes dinámicos
            track.style.transform = `translateX(-${(100 / slideCount) * currentIndex}%)`;
            
            dots.forEach(dot => dot.classList.remove('active'));
            dots[currentIndex].classList.add('active');
        }

        function nextSlide() {
            let nextIndex = (currentIndex + 1) % slideCount;
            updateSlide(nextIndex);
        }

        function startAutoPlay() {
            autoPlayInterval = setInterval(nextSlide, 5000);
        }

        function stopAutoPlay() {
            clearInterval(autoPlayInterval);
        }

        // Eventos táctiles y clics en dots de navegación
        dots.forEach(dot => {
            dot.addEventListener('click', function() {
                stopAutoPlay(); // Frenar auto-reproducción si el usuario toma control manual
                const index = parseInt(this.dataset.index);
                updateSlide(index);
                startAutoPlay(); // Reiniciar intervalo
            });
        });

        // Iniciar flujo del Slider
        startAutoPlay();
    });
})();

// ==========================================================================
// MODULO 5: [SNIPPET 4] - Notificación Social Flotante (Social Proof Toast)
// ==========================================================================
(() => {
    document.addEventListener('DOMContentLoaded', () => {
        const toast = document.getElementById('cc-cmp-toast-box');

        if (!toast) return;

        // Ejecutar secuencia asíncrona temporizada para animación de entrada y salida
        setTimeout(() => {
            // Mostrar del layout
            toast.classList.remove('hidden');
            
            // Forzar reflow para que el navegador ejecute la transición de entrada
            setTimeout(() => {
                toast.classList.add('visible');
            }, 50);

            // Programar la desaparición automática
            setTimeout(() => {
                toast.classList.remove('visible');
                
                // Dar tiempo a la transición de salida antes de retirarlo del layout
                setTimeout(() => {
                    toast.classList.add('hidden');
                }, 500);

            }, 6000); // Duración de visibilidad de la notificación (6 segundos)

        }, 4000); // Retardo inicial de aparición tras cargar la página (4 segundos)
    });
})();