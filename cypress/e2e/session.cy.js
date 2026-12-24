describe('Session', () => {
    const email = Cypress.expose('email')
    const password = Cypress.expose('password')

    const getUser = (token) => cy.request({
        url: '/api/users',
        headers: { accept: 'application/json', authorization: `Bearer ${token}` },
        failOnStatusCode: false,
    })

    beforeEach(() => {
        cy.api_resetDb().its('status').should('equal', 204)
        cy.api_createUser(email, password).its('body.accessToken').as('token')
    })

    it('should stay logged in on every page after logging in on a board', () => {
        cy.request('POST', '/api/boards', { name: 'Public board' }).then(({ body }) => {
            cy.visit(`/board/${body.id}`)
        })
        cy.getByData('login-menu').click()
        cy.login_ui(email, password)
        cy.contains('#loginMessage', 'User is logged in').should('be.visible')

        cy.visit('/')
        cy.contains('#loginMessage', 'User is logged in').should('be.visible')

        // Logging out applies everywhere too
        cy.getByData('logged-user').click()
        cy.contains('Log out').click()
        cy.getByData('login-menu').should('be.visible')
        cy.getCookie('trello_token').should('not.exist')
    })

    it('should return the user without the password hash', () => {
        cy.get('@token').then(getUser).then(({ status, body }) => {
            expect(status).to.equal(200)
            expect(body.user.email).to.equal(email)
            expect(body.user).not.to.have.property('password')
        })
    })

    it('should reject a token that was tampered with', () => {
        cy.get('@token').then((token) => {
            const [header, payload] = token.split('.')
            getUser(`${header}.${payload}.fake`).its('status').should('equal', 403)
        })
    })

    it('should not expose the database', () => {
        ['/db', '/api/db', '/public/data/data.json', '/public/dat%61/data.json'].forEach((url) => {
            cy.request({ url, headers: { accept: 'application/json' }, failOnStatusCode: false })
                .its('status').should('equal', 404)
        })
    })

    it('should not list users', () => {
        ['/Users', '/tasks/1/users', '/tasks/1/%75sers'].forEach((url) => {
            cy.request({ url, headers: { accept: 'application/json' }, failOnStatusCode: false })
                .its('status').should('equal', 401)
        })
    })

    it('should not let anyone change a password without logging in', () => {
        ['/api/users/1', '/666/users/1', '/api/666/users/1', '/API/666/Users/1'].forEach((url) => {
            cy.request({ method: 'PATCH', url, body: { password: 'changed' }, failOnStatusCode: false })
                .its('status').should('equal', 401)
        })
        cy.request('POST', '/api/login', { email, password }).its('status').should('equal', 200)
    })
})
