describe('Boards', () => {
    const createBoard = (name) => cy.request('POST', '/api/boards', { name }).its('body')
    const createList = (boardId, title) => cy.request('POST', '/api/lists', { boardId, title }).its('body')
    const createTask = (boardId, listId, title) => cy.request('POST', '/api/tasks', { boardId, listId, title }).its('body')

    beforeEach(() => {
        cy.api_resetDb().its('status').should('equal', 204)
    })

    it('should save a task description with Enter', () => {
        cy.intercept('PATCH', '**/api/tasks/*').as('saveTask')
        createBoard('Board').then((board) => {
            createList(board.id, 'List').then((list) => {
                createTask(board.id, list.id, 'Task')
            })
            cy.visit(`/board/${board.id}`)
        })
        cy.getByData('task').click('right')
        cy.getByData('task-description').click()
        cy.getByData('task-description-input').type('Saved with Enter{enter}')

        cy.getByData('task-description-input').should('not.be.visible')
        cy.contains('.TaskModule_description', 'Saved with Enter').should('be.visible')
        cy.wait('@saveTask').its('response.statusCode').should('equal', 200)

        cy.reload()
        cy.getByData('task').click('right')
        cy.contains('.TaskModule_description', 'Saved with Enter').should('be.visible')
    })

    it('should restore the task description on cancel', () => {
        createBoard('Board').then((board) => {
            createList(board.id, 'List').then((list) => {
                createTask(board.id, list.id, 'Task').then(({ id }) => {
                    cy.request('PATCH', `/api/tasks/${id}`, { description: 'Original' })
                })
                createTask(board.id, list.id, 'Another task')
            })
            cy.visit(`/board/${board.id}`)
        })
        cy.getByData('task').first().click('right')
        cy.contains('.TaskModule_description', 'Original').click()
        cy.getByData('task-description-input').type(' and more')
        cy.get('.TaskModule_options .Cancel').click()
        cy.contains('.TaskModule_description', /^\s*Original\s*$/).should('be.visible')

        // Text that wasn't saved doesn't end up in the next task either
        cy.contains('.TaskModule_description', 'Original').click()
        cy.getByData('task-description-input').should('have.value', 'Original').type(' and more')
        cy.get('.Overlay:visible').click('left')
        cy.contains('[data-cy=task]', 'Another task').click('right')
        cy.getByData('task-description').should('be.visible').click()
        cy.getByData('task-description-input').should('have.value', '')
    })

    it('should keep the open task when another task changes', () => {
        createBoard('Board').then((board) => {
            createList(board.id, 'List').then((list) => {
                createTask(board.id, list.id, 'Open task')
                createTask(board.id, list.id, 'Another task').its('id').as('anotherId')
            })
            cy.visit(`/board/${board.id}`)
        })
        cy.contains('[data-cy=task]', 'Open task').click('right')
        cy.getByData('task-module-name').should('have.value', 'Open task')

        cy.get('@anotherId').then(id => cy.request('PATCH', `/api/tasks/${id}`, { title: 'Changed' }))
        cy.contains('[data-cy=task]', 'Changed').should('exist')
        cy.getByData('task-module-name').should('have.value', 'Open task')
    })

    it('should ignore changes to tasks on other boards', () => {
        createBoard('Other board').then((other) => {
            createList(other.id, 'Other list').then((list) => {
                createTask(other.id, list.id, 'Other task').its('id').as('otherId')
            })
        })
        createBoard('Board').then((board) => {
            createList(board.id, 'List').its('id').as('listId')
            cy.visit(`/board/${board.id}`)
            cy.getByData('list').should('have.length', 1)

            // An error in the app would fail this test
            cy.get('@otherId').then(id => cy.request('PATCH', `/api/tasks/${id}`, { title: 'Changed' }))
            cy.get('@listId').then(id => createTask(board.id, id, 'New task'))
        })
        cy.contains('[data-cy=task]', 'New task').should('be.visible')
    })

    it('should close the list menu after deleting a list', () => {
        createBoard('Board').then((board) => {
            createList(board.id, 'First')
            createList(board.id, 'Second')
            cy.visit(`/board/${board.id}`)
        })
        cy.getByData('list').should('have.length', 2).first().as('first')
        cy.get('@first').find('.dropdown').click()
        cy.get('@first').contains('Delete list').click()

        cy.getByData('list').should('have.length', 1)
        cy.getByData('list-name').should('have.value', 'Second')
        cy.contains('Delete list').should('not.be.visible')
        cy.get('.invisible-overlay').should('not.be.visible')
    })

    it('should keep the other boards when a board that is not shown is deleted', () => {
        const email = Cypress.expose('email')
        const password = Cypress.expose('password')

        cy.api_createUser(email, password).its('body.accessToken').then((token) => {
            cy.request({
                method: 'POST',
                url: '/api/boards',
                body: { name: 'Private' },
                headers: { authorization: `Bearer ${token}` },
            }).its('body.id').as('privateId')
        })
        createBoard('Public')
        cy.visit('/')
        cy.getByData('board-item').should('have.length', 1).and('contain', 'Public')

        cy.get('@privateId').then(id => cy.request('DELETE', `/api/boards/${id}`))
        // Updates arrive in order, so once this board shows up the deletion was handled
        createBoard('Newer')
        cy.contains('[data-cy=board-item]', 'Newer').should('be.visible')
        cy.contains('[data-cy=board-item]', 'Public').should('be.visible')
    })
})
