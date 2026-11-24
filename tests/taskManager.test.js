'use strict';

const { expect } = chai;

/** Storage falso en memoria: así las pruebas no tocan el LocalStorage real. */
function createMemoryStorage() {
  const data = {};
  return {
    getItem: (key) => (key in data ? data[key] : null),
    setItem: (key, value) => { data[key] = String(value); },
    removeItem: (key) => { delete data[key]; },
  };
}

/** Lee lo que TaskManager guardó en el storage. */
function readStored(storage) {
  return JSON.parse(storage.getItem('test'));
}

const FUTURE_DATE = '2099-12-31';

/* =====================================================================
 * Pruebas unitarias de la clase TaskManager
 * ===================================================================== */
describe('TaskManager', () => {
  let storage;
  let manager;

  beforeEach(() => {
    storage = createMemoryStorage();
    manager = new TaskManager(storage, 'test');
  });

  describe('addTask (Agregar)', () => {
    it('agrega una tarea con todos sus datos y un id', () => {
      const task = manager.addTask('Tarea 1', 'Descripción 1', 'Juan', FUTURE_DATE, 'EN PROGRESO');

      expect(manager.tasks).to.have.lengthOf(1);
      expect(task).to.deep.equal({
        id: 1,
        name: 'Tarea 1',
        description: 'Descripción 1',
        assignedTo: 'Juan',
        dueDate: FUTURE_DATE,
        status: 'EN PROGRESO',
      });
    });

    it('asigna ids únicos e incrementales', () => {
      const a = manager.addTask('A', 'desc A', 'Juan', FUTURE_DATE);
      const b = manager.addTask('B', 'desc B', 'Ana', FUTURE_DATE);
      expect(a.id).to.equal(1);
      expect(b.id).to.equal(2);
    });

    it('usa PENDIENTE como estado por defecto', () => {
      const task = manager.addTask('A', 'desc A', 'Juan', FUTURE_DATE);
      expect(task.status).to.equal('PENDIENTE');
    });

    it('guarda la tarea nueva en el storage', () => {
      manager.addTask('A', 'desc A', 'Juan', FUTURE_DATE);
      expect(readStored(storage).tasks).to.have.lengthOf(1);
      expect(readStored(storage).tasks[0].name).to.equal('A');
    });
  });

  describe('deleteTask (Eliminar)', () => {
    it('elimina la tarea indicada y deja las demás', () => {
      const a = manager.addTask('A', 'desc A', 'Juan', FUTURE_DATE);
      const b = manager.addTask('B', 'desc B', 'Ana', FUTURE_DATE);

      const result = manager.deleteTask(a.id);

      expect(result).to.equal(true);
      expect(manager.tasks).to.have.lengthOf(1);
      expect(manager.getTaskById(a.id)).to.equal(null);
      expect(manager.getTaskById(b.id)).to.not.equal(null);
    });

    it('devuelve false si la tarea no existe', () => {
      manager.addTask('A', 'desc A', 'Juan', FUTURE_DATE);
      expect(manager.deleteTask(999)).to.equal(false);
      expect(manager.tasks).to.have.lengthOf(1);
    });

    it('elimina la tarea también del storage', () => {
      const a = manager.addTask('A', 'desc A', 'Juan', FUTURE_DATE);
      manager.deleteTask(a.id);
      expect(readStored(storage).tasks).to.have.lengthOf(0);
    });
  });

  describe('updateTask (Actualizar)', () => {
    it('actualiza los campos indicados', () => {
      const task = manager.addTask('A', 'desc A', 'Juan', FUTURE_DATE);

      manager.updateTask(task.id, { name: 'A editada', status: 'REVISIÓN' });

      const updated = manager.getTaskById(task.id);
      expect(updated.name).to.equal('A editada');
      expect(updated.status).to.equal('REVISIÓN');
      expect(updated.description).to.equal('desc A'); // lo demás no cambia
    });

    it('no permite cambiar el id', () => {
      const task = manager.addTask('A', 'desc A', 'Juan', FUTURE_DATE);
      manager.updateTask(task.id, { id: 50 });
      expect(manager.getTaskById(task.id)).to.not.equal(null);
      expect(manager.getTaskById(50)).to.equal(null);
    });

    it('devuelve null si la tarea no existe', () => {
      expect(manager.updateTask(999, { name: 'X' })).to.equal(null);
    });

    it('guarda los cambios en el storage', () => {
      const task = manager.addTask('A', 'desc A', 'Juan', FUTURE_DATE);
      manager.updateTask(task.id, { name: 'Nuevo nombre' });
      expect(readStored(storage).tasks[0].name).to.equal('Nuevo nombre');
    });
  });

  describe('assignTo (Asignar a)', () => {
    it('cambia la persona asignada', () => {
      const task = manager.addTask('A', 'desc A', 'Juan', FUTURE_DATE);
      manager.assignTo(task.id, 'Laura');
      expect(manager.getTaskById(task.id).assignedTo).to.equal('Laura');
    });

    it('guarda la nueva asignación en el storage', () => {
      const task = manager.addTask('A', 'desc A', 'Juan', FUTURE_DATE);
      manager.assignTo(task.id, 'Laura');
      expect(readStored(storage).tasks[0].assignedTo).to.equal('Laura');
    });

    it('devuelve null si la tarea no existe', () => {
      expect(manager.assignTo(999, 'Laura')).to.equal(null);
    });
  });

  describe('markAsDone', () => {
    it('cambia el estado a HECHO', () => {
      const task = manager.addTask('A', 'desc A', 'Juan', FUTURE_DATE);
      manager.markAsDone(task.id);
      expect(manager.getTaskById(task.id).status).to.equal('HECHO');
    });
  });

  describe('load (LocalStorage)', () => {
    it('recupera las tareas guardadas por otra instancia', () => {
      manager.addTask('A', 'desc A', 'Juan', FUTURE_DATE);
      manager.addTask('B', 'desc B', 'Ana', FUTURE_DATE);

      const reopened = new TaskManager(storage, 'test'); // simula reabrir el navegador
      expect(reopened.load()).to.equal(true);
      expect(reopened.tasks.map((t) => t.name)).to.deep.equal(['A', 'B']);
    });

    it('continúa la numeración de ids tras cargar', () => {
      manager.addTask('A', 'desc A', 'Juan', FUTURE_DATE);
      manager.addTask('B', 'desc B', 'Ana', FUTURE_DATE);

      const reopened = new TaskManager(storage, 'test');
      reopened.load();
      expect(reopened.addTask('C', 'desc C', 'Leo', FUTURE_DATE).id).to.equal(3);
    });

    it('devuelve false si no hay nada guardado', () => {
      expect(manager.load()).to.equal(false);
      expect(manager.tasks).to.have.lengthOf(0);
    });

    it('ignora datos corruptos sin romperse', () => {
      storage.setItem('test', '{esto no es JSON');
      expect(manager.load()).to.equal(false);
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
    manager = new TaskManager(createMemoryStorage(), 'test');
    container = document.createElement('div');
    document.getElementById('fixture').appendChild(container);
  });

  afterEach(() => {
    container.remove();
  });

  it('al agregar una tarea, aparece en el grupo de la lista HTML', () => {
    const task = manager.addTask('Tarea UI', 'Probar el render', 'Juan', FUTURE_DATE, 'EN PROGRESO');
    manager.render(container);

    const card = container.querySelector(`[data-task-id="${task.id}"]`);
    expect(card, 'la tarjeta debe existir').to.not.equal(null);
    expect(card.closest('.list-group').dataset.status).to.equal('EN PROGRESO');
    expect(card.querySelector('.task-name').textContent).to.equal('Tarea UI');
    expect(card.querySelector('.task-assigned').textContent).to.equal('Juan');
    expect(card.querySelector('.task-due').textContent).to.equal('31/12/2099');
  });

  it('al eliminar una tarea, desaparece del grupo de la lista HTML', () => {
    const a = manager.addTask('Se queda', 'desc', 'Juan', FUTURE_DATE);
    const b = manager.addTask('Se va', 'desc', 'Ana', FUTURE_DATE);
    manager.render(container);
    expect(container.querySelectorAll('.task-card')).to.have.lengthOf(2);

    manager.deleteTask(b.id);
    manager.render(container);

    expect(container.querySelector(`[data-task-id="${b.id}"]`)).to.equal(null);
    expect(container.querySelector(`[data-task-id="${a.id}"]`)).to.not.equal(null);
    expect(container.querySelectorAll('.task-card')).to.have.lengthOf(1);
  });

  it('al actualizar el estado, la tarjeta cambia de columna', () => {
    const task = manager.addTask('Mover', 'desc', 'Juan', FUTURE_DATE, 'PENDIENTE');
    manager.updateTask(task.id, { status: 'HECHO' });
    manager.render(container);

    const card = container.querySelector(`[data-task-id="${task.id}"]`);
    expect(card.closest('.list-group').dataset.status).to.equal('HECHO');
  });

  it('pinta una columna por cada estado', () => {
    manager.render(container);
    const statuses = [...container.querySelectorAll('.task-list')].map((ul) => ul.dataset.status);
    expect(statuses).to.deep.equal(['PENDIENTE', 'EN PROGRESO', 'REVISIÓN', 'HECHO']);
  });

  it('escapa el HTML que escribe el usuario', () => {
    manager.addTask('<img src=x onerror=alert(1)>', 'desc', 'Juan', FUTURE_DATE);
    manager.render(container);
    expect(container.querySelector('img')).to.equal(null);
    expect(container.querySelector('.task-name').textContent).to.equal('<img src=x onerror=alert(1)>');
  });
});

/* =====================================================================
 * Pruebas de la validación del formulario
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
