'use strict';

const { expect } = chai;

/* =====================================================================
 * API falsa en memoria
 * ---------------------------------------------------------------------
 * TaskManager ya no usa localStorage: llama a un objeto "api" que hace
 * fetch al backend. En las pruebas NO queremos depender de que Spring
 * Boot y MySQL estén encendidos, así que le pasamos una API falsa que
 * hace lo mismo pero guardando las tareas en un arreglo.
 * (Es la misma idea que @MockitoBean en las pruebas de Spring: sección 6
 * de la guía de estudio.)
 * ===================================================================== */
function createFakeApi() {
  const db = [];     // "base de datos" en memoria
  let nextId = 1;    // simula el AUTO_INCREMENT de MySQL

  return {
    db, // lo exponemos para revisar qué "llegó al servidor"

    async getTasks() {
      // Devolvemos copias, como hace un servidor de verdad.
      return db.map((task) => ({ ...task }));
    },

    async createTask(task) {
      const created = { id: nextId, ...task };
      nextId += 1;
      db.push(created);
      return { ...created };
    },

    async updateTask(id, task) {
      const index = db.findIndex((t) => t.id === id);
      if (index === -1) throw new Error('404: no existe la tarea ' + id);
      db[index] = { id, ...task };
      return { ...db[index] };
    },

    async deleteTask(id) {
      const index = db.findIndex((t) => t.id === id);
      if (index === -1) throw new Error('404: no existe la tarea ' + id);
      db.splice(index, 1);
      return null;
    },
  };
}

const FUTURE_DATE = '2099-12-31';

/* =====================================================================
 * Pruebas unitarias de la clase TaskManager
 * Los métodos son async, así que las pruebas también: Mocha espera a que
 * termine la Promesa antes de revisar los resultados.
 * ===================================================================== */
describe('TaskManager', () => {
  let fakeApi;
  let manager;

  beforeEach(() => {
    fakeApi = createFakeApi();
    manager = new TaskManager(fakeApi);
  });

  describe('addTask (Agregar)', () => {
    it('crea la tarea en el servidor y usa el id que devuelve', async () => {
      const task = await manager.addTask('Tarea 1', 'Descripción 1', 'Juan', FUTURE_DATE, 'EN PROGRESO');

      expect(manager.tasks).to.have.lengthOf(1);
      expect(task).to.deep.equal({
        id: 1,
        name: 'Tarea 1',
        description: 'Descripción 1',
        assignedTo: 'Juan',
        dueDate: FUTURE_DATE,
        status: 'EN PROGRESO',
      });
      expect(fakeApi.db).to.have.lengthOf(1);
    });

    it('los ids vienen del servidor (únicos e incrementales)', async () => {
      const a = await manager.addTask('A', 'desc A', 'Juan', FUTURE_DATE);
      const b = await manager.addTask('B', 'desc B', 'Ana', FUTURE_DATE);
      expect(a.id).to.equal(1);
      expect(b.id).to.equal(2);
    });

    it('usa PENDIENTE como estado por defecto', async () => {
      const task = await manager.addTask('A', 'desc A', 'Juan', FUTURE_DATE);
      expect(task.status).to.equal('PENDIENTE');
    });
  });

  describe('load (GET al servidor)', () => {
    it('trae las tareas que ya estaban guardadas en el servidor', async () => {
      await fakeApi.createTask({ name: 'A', description: 'desc A', assignedTo: 'Juan', dueDate: FUTURE_DATE, status: 'PENDIENTE' });
      await fakeApi.createTask({ name: 'B', description: 'desc B', assignedTo: 'Ana', dueDate: FUTURE_DATE, status: 'HECHO' });

      await manager.load();

      expect(manager.tasks.map((t) => t.name)).to.deep.equal(['A', 'B']);
    });

    it('si el servidor falla, el error llega a quien llamó a load()', async () => {
      fakeApi.getTasks = async () => { throw new Error('No se pudo conectar con el servidor.'); };
      let caught = null;
      try {
        await manager.load();
      } catch (error) {
        caught = error;
      }
      expect(caught).to.not.equal(null);
      expect(caught.message).to.match(/No se pudo conectar/);
    });
  });

  describe('deleteTask (Eliminar)', () => {
    it('elimina la tarea en el servidor y en la copia local', async () => {
      const a = await manager.addTask('A', 'desc A', 'Juan', FUTURE_DATE);
      const b = await manager.addTask('B', 'desc B', 'Ana', FUTURE_DATE);

      const result = await manager.deleteTask(a.id);

      expect(result).to.equal(true);
      expect(manager.getTaskById(a.id)).to.equal(null);
      expect(manager.getTaskById(b.id)).to.not.equal(null);
      expect(fakeApi.db.map((t) => t.id)).to.deep.equal([b.id]);
    });

    it('devuelve false si la tarea no existe (y no llama al servidor)', async () => {
      await manager.addTask('A', 'desc A', 'Juan', FUTURE_DATE);
      expect(await manager.deleteTask(999)).to.equal(false);
      expect(fakeApi.db).to.have.lengthOf(1);
    });
  });

  describe('updateTask (Actualizar)', () => {
    it('actualiza los campos indicados y conserva los demás', async () => {
      const task = await manager.addTask('A', 'desc A', 'Juan', FUTURE_DATE);

      await manager.updateTask(task.id, { name: 'A editada', status: 'REVISIÓN' });

      const updated = manager.getTaskById(task.id);
      expect(updated.name).to.equal('A editada');
      expect(updated.status).to.equal('REVISIÓN');
      expect(updated.description).to.equal('desc A'); // lo demás no cambia
      expect(fakeApi.db[0].name).to.equal('A editada'); // llegó al servidor
    });

    it('envía la tarea COMPLETA en el PUT (el backend valida todos los campos)', async () => {
      const task = await manager.addTask('A', 'desc A', 'Juan', FUTURE_DATE);
      let sentBody = null;
      const originalUpdate = fakeApi.updateTask;
      fakeApi.updateTask = async (id, body) => {
        sentBody = body;
        return originalUpdate(id, body);
      };

      await manager.updateTask(task.id, { status: 'HECHO' });

      expect(sentBody).to.have.all.keys('name', 'description', 'assignedTo', 'dueDate', 'status');
    });

    it('no permite cambiar el id', async () => {
      const task = await manager.addTask('A', 'desc A', 'Juan', FUTURE_DATE);
      await manager.updateTask(task.id, { id: 50 });
      expect(manager.getTaskById(task.id)).to.not.equal(null);
      expect(manager.getTaskById(50)).to.equal(null);
    });

    it('devuelve null si la tarea no existe', async () => {
      expect(await manager.updateTask(999, { name: 'X' })).to.equal(null);
    });
  });

  describe('assignTo y markAsDone', () => {
    it('assignTo cambia la persona asignada', async () => {
      const task = await manager.addTask('A', 'desc A', 'Juan', FUTURE_DATE);
      await manager.assignTo(task.id, 'Laura');
      expect(manager.getTaskById(task.id).assignedTo).to.equal('Laura');
    });

    it('markAsDone cambia el estado a HECHO', async () => {
      const task = await manager.addTask('A', 'desc A', 'Juan', FUTURE_DATE);
      await manager.markAsDone(task.id);
      expect(manager.getTaskById(task.id).status).to.equal('HECHO');
      expect(fakeApi.db[0].status).to.equal('HECHO');
    });
  });
});

/* =====================================================================
 * Pruebas de las funciones de la UI (render en la lista HTML)
 * ===================================================================== */
describe('UI: lista de tareas', () => {
  let manager;
  let container;

  beforeEach(() => {
    manager = new TaskManager(createFakeApi());
    container = document.createElement('div');
    document.getElementById('fixture').appendChild(container);
  });

  afterEach(() => {
    container.remove();
  });

  it('al agregar una tarea, aparece en el grupo de la lista HTML', async () => {
    const task = await manager.addTask('Tarea UI', 'Probar el render', 'Juan', FUTURE_DATE, 'EN PROGRESO');
    manager.render(container);

    const card = container.querySelector(`[data-task-id="${task.id}"]`);
    expect(card, 'la tarjeta debe existir').to.not.equal(null);
    expect(card.closest('.list-group').dataset.status).to.equal('EN PROGRESO');
    expect(card.querySelector('.task-name').textContent).to.equal('Tarea UI');
    expect(card.querySelector('.task-assigned').textContent).to.equal('Juan');
    expect(card.querySelector('.task-due').textContent).to.equal('31/12/2099');
  });

  it('al eliminar una tarea, desaparece del grupo de la lista HTML', async () => {
    const a = await manager.addTask('Se queda', 'desc', 'Juan', FUTURE_DATE);
    const b = await manager.addTask('Se va', 'desc', 'Ana', FUTURE_DATE);
    manager.render(container);
    expect(container.querySelectorAll('.task-card')).to.have.lengthOf(2);

    await manager.deleteTask(b.id);
    manager.render(container);

    expect(container.querySelector(`[data-task-id="${b.id}"]`)).to.equal(null);
    expect(container.querySelector(`[data-task-id="${a.id}"]`)).to.not.equal(null);
    expect(container.querySelectorAll('.task-card')).to.have.lengthOf(1);
  });

  it('al actualizar el estado, la tarjeta cambia de columna', async () => {
    const task = await manager.addTask('Mover', 'desc', 'Juan', FUTURE_DATE, 'PENDIENTE');
    await manager.updateTask(task.id, { status: 'HECHO' });
    manager.render(container);

    const card = container.querySelector(`[data-task-id="${task.id}"]`);
    expect(card.closest('.list-group').dataset.status).to.equal('HECHO');
  });

  it('pinta una columna por cada estado', () => {
    manager.render(container);
    const statuses = [...container.querySelectorAll('.task-list')].map((ul) => ul.dataset.status);
    expect(statuses).to.deep.equal(['PENDIENTE', 'EN PROGRESO', 'REVISIÓN', 'HECHO']);
  });

  it('escapa el HTML que escribe el usuario', async () => {
    await manager.addTask('<img src=x onerror=alert(1)>', 'desc', 'Juan', FUTURE_DATE);
    manager.render(container);
    expect(container.querySelector('img')).to.equal(null);
    expect(container.querySelector('.task-name').textContent).to.equal('<img src=x onerror=alert(1)>');
  });
});

/* =====================================================================
 * Pruebas de la validación del formulario (no cambia: es una función pura)
 * ===================================================================== */
describe('validateTaskForm', () => {
  const valid = {
    name: 'Tarea válida',
    description: 'Una descripción',
    assignedTo: 'Juan Ramos',
    dueDate: FUTURE_DATE,
    status: 'PENDIENTE',
  };

  it('no devuelve errores con datos válidos', () => {
    expect(validateTaskForm(valid)).to.deep.equal({});
  });

  it('marca todos los campos vacíos con un mensaje', () => {
    const errors = validateTaskForm({ name: '', description: '', assignedTo: '', dueDate: '', status: '' });
    expect(errors).to.have.all.keys('name', 'description', 'assignedTo', 'dueDate', 'status');
  });

  it('rechaza un nombre demasiado corto', () => {
    expect(validateTaskForm({ ...valid, name: 'ab' }).name).to.match(/al menos 3/);
  });

  it('rechaza "Asignado a" con números', () => {
    expect(validateTaskForm({ ...valid, assignedTo: 'Juan123' }).assignedTo).to.match(/solo puede contener letras/);
  });

  it('rechaza una fecha pasada en una tarea nueva', () => {
    expect(validateTaskForm({ ...valid, dueDate: '2000-01-01' }).dueDate).to.match(/anterior a hoy/);
  });

  it('permite conservar la fecha pasada original al editar', () => {
    const errors = validateTaskForm({ ...valid, dueDate: '2000-01-01' }, { originalDueDate: '2000-01-01' });
    expect(errors).to.not.have.property('dueDate');
  });

  it('rechaza un estado que no está en la lista', () => {
    expect(validateTaskForm({ ...valid, status: 'CANCELADA' })).to.have.property('status');
  });
});
