from datetime import timedelta

from django.utils import timezone
from rest_framework.test import APITestCase


class ApiFlowTests(APITestCase):
    def signup(self, role, email):
        r = self.client.post('/api/auth/register', {'name': 'N', 'email': email, 'password': 'secret1', 'role': role}, format='json')
        self.assertEqual(r.status_code, 201, r.data)
        return r.data['token']

    def as_user(self, token):
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}' if token else '')

    def payload(self, **kw):
        base = {'title': 'Concert', 'description': 'Desc', 'location': 'Dakar', 'category': 'Concert',
                'date': (timezone.now() + timedelta(days=5)).isoformat(), 'capacity': 2, 'isPublic': True, 'image': ''}
        base.update(kw)
        return base

    def test_full_flow(self):
        orga = self.signup('organizer', 'o@t.test')
        part = self.signup('participant', 'p@t.test')

        # auth
        r = self.client.post('/api/auth/register', {'name': 'X', 'email': 'o@t.test', 'password': 'secret1'}, format='json')
        self.assertEqual((r.status_code, r.data['message']), (409, 'Cet email est déjà utilisé.'))
        r = self.client.post('/api/auth/login', {'email': 'o@t.test', 'password': 'bad'}, format='json')
        self.assertEqual(r.status_code, 401)
        r = self.client.post('/api/auth/login', {'email': 'O@t.test', 'password': 'secret1'}, format='json')
        self.assertEqual(r.status_code, 200)

        # un participant ne peut pas créer d'événement ; un visiteur non plus
        self.as_user(part)
        self.assertEqual(self.client.post('/api/events', self.payload(), format='json').status_code, 403)
        self.as_user(None)
        self.assertEqual(self.client.post('/api/events', self.payload(), format='json').status_code, 401)

        # création (public + privé)
        self.as_user(orga)
        pub = self.client.post('/api/events', self.payload(), format='json')
        self.assertEqual(pub.status_code, 201, pub.data)
        priv = self.client.post('/api/events', self.payload(title='Privé', isPublic=False), format='json').data
        pub = pub.data
        self.assertEqual(pub['registrations'], 0)
        self.assertEqual(self.client.post('/api/events', self.payload(title=''), format='json').status_code, 400)

        # catalogue public : visiteurs ne voient pas le privé, filtres OK
        self.as_user('token-invalide')  # un token invalide est ignoré sur les pages publiques
        r = self.client.get('/api/events')
        self.assertEqual([e['title'] for e in r.data], ['Concert'])
        self.assertEqual(len(self.client.get('/api/events?location=thi').data), 0)
        self.assertEqual(len(self.client.get('/api/events?category=Concert').data), 1)
        self.assertEqual(self.client.get('/api/events?date=nimporte').status_code, 400)

        # événement privé : visiteur 401, connecté OK
        self.as_user(None)
        self.assertEqual(self.client.get(f"/api/events/{priv['id']}").status_code, 401)
        self.as_user(part)
        self.assertEqual(self.client.get(f"/api/events/{priv['id']}").status_code, 200)

        # vues : +1 pour un visiteur, pas pour le propriétaire
        self.as_user(None)
        self.client.get(f"/api/events/{pub['id']}")   # visiteur : +1
        self.as_user(orga)
        self.client.get(f"/api/events/{pub['id']}")   # propriétaire : +0
        mine = {e['id']: e for e in self.client.get('/api/events/mine').data}
        self.assertEqual(mine[pub['id']]['views'], 1)

        # inscription
        self.as_user(part)
        eid = pub['id']
        self.assertEqual(self.client.post(f'/api/events/{eid}/register').status_code, 201)
        r = self.client.post(f'/api/events/{eid}/register')
        self.assertEqual((r.status_code, r.data['message']), (409, 'Vous êtes déjà inscrit.'))
        self.assertTrue(self.client.get(f'/api/events/{eid}/registered').data['registered'])
        self.assertEqual(len(self.client.get('/api/events/registered/me').data), 1)

        # un organisateur ne peut pas s'inscrire
        self.as_user(orga)
        self.assertEqual(self.client.post(f'/api/events/{eid}/register').status_code, 403)

        # capacité (2 places)
        p2 = self.signup('participant', 'p2@t.test')
        p3 = self.signup('participant', 'p3@t.test')
        self.as_user(p2)
        self.assertEqual(self.client.post(f'/api/events/{eid}/register').status_code, 201)
        self.as_user(p3)
        r = self.client.post(f'/api/events/{eid}/register')
        self.assertEqual((r.status_code, r.data['message']), (409, 'Cet événement est complet.'))

        # liste des participants : propriétaire seulement
        self.as_user(orga)
        r = self.client.get(f'/api/events/{eid}/participants')
        self.assertEqual([p['email'] for p in r.data], ['p@t.test', 'p2@t.test'])
        self.assertEqual(self.client.get('/api/events/mine').data[0]['registrations'], 2)
        other = self.signup('organizer', 'o2@t.test')
        self.as_user(other)
        self.assertEqual(self.client.get(f'/api/events/{eid}/participants').status_code, 403)
        self.assertEqual(self.client.put(f'/api/events/{eid}', {'title': 'Hack'}, format='json').status_code, 403)
        self.assertEqual(self.client.delete(f'/api/events/{eid}').status_code, 403)

        # modification / suppression par le propriétaire
        self.as_user(orga)
        r = self.client.put(f'/api/events/{eid}', {'title': 'Nouveau titre'}, format='json')
        self.assertEqual((r.status_code, r.data['title']), (200, 'Nouveau titre'))
        self.assertEqual(self.client.delete(f'/api/events/{eid}').status_code, 204)
        self.assertEqual(self.client.get(f'/api/events/{eid}').status_code, 404)

        # désinscription
        self.as_user(part)
        self.assertEqual(self.client.delete(f"/api/events/{priv['id']}/register").status_code, 204)