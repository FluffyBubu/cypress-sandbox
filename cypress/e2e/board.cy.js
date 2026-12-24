describe('Boards', () => {
    const createBoard = (name) => cy.request('POST', '/api/boards', { name }).its('body')
    const createList = (boardId, title) => cy.request('POST', '/api/lists', { boardId, title }).its('body')
    const createTask = (boardId, listId, title) => cy.request('POST', '/api/tasks', { boardId, listId, title }).its('body')

    beforeEach(() => {
        cy.api_resetDb().its('status').should('equal', 204)
    })

    it('should save a task description with Enter', () => {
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

        cy.reload()
        cy.getByData('task').click('right')
        cy.contains('.TaskModule_description', 'Saved with Enter').should('be.visible')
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
