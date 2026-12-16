import Entity from './Entity';
import createRequest from './createRequest';

export default class ChatAPI extends Entity {
  constructor(baseUrl = 'http://localhost:3000') {
    super();
    this.baseUrl = baseUrl;
  }

  create(data) {
    return createRequest({
      url: `${this.baseUrl}/new-user`,
      method: 'POST',
      data,
    });
  }
}
